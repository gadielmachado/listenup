-- =================================================================
-- CONFIGURAÇÃO COMPLETA DO BANCO DE DADOS - LISTENUP
-- Execute este script integralmente no Supabase SQL Editor
-- =================================================================

-- LIMPAR DADOS EXISTENTES (descomente se necessário)
-- DROP TABLE IF EXISTS lesson_attempts CASCADE;
-- DROP TABLE IF EXISTS user_progress CASCADE;
-- DROP TABLE IF EXISTS lesson_daily_check CASCADE;
-- DROP TABLE IF EXISTS daily_progress CASCADE;
-- DROP TABLE IF EXISTS lesson_statistics CASCADE;
-- DROP TABLE IF EXISTS user_xp CASCADE;
-- DROP TABLE IF EXISTS study_streak CASCADE;
-- DROP FUNCTION IF EXISTS record_lesson_completion_with_daily_progress CASCADE;

-- =================================================================
-- 1. TABELAS PRINCIPAIS
-- =================================================================

-- Tabela de progresso geral por usuário (multi-dispositivo com tenant)
CREATE TABLE IF NOT EXISTS user_progress (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL,
    track_id INTEGER,
    completion_percentage INTEGER DEFAULT 0,
    is_completed BOOLEAN DEFAULT FALSE,
    accuracy_percentage REAL DEFAULT 0.0,
    time_spent_seconds INTEGER DEFAULT 0,
    attempts INTEGER DEFAULT 0,
    last_attempt_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, lesson_id, track_id)
);

-- Tabela para registrar cada lição concluída (dados detalhados da conclusão)
CREATE TABLE IF NOT EXISTS lesson_attempts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL,
    lesson_title TEXT,
    palavras_aprendidas INTEGER DEFAULT 0,
    tempo_gasto_seconds INTEGER DEFAULT 0,
    acertos INTEGER DEFAULT 0,
    total_questions INTEGER DEFAULT 0,
    accuracy_percentage REAL DEFAULT 0.0,
    xp_earned INTEGER DEFAULT 100,
    completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    date_completed DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela para controle de streak diário
CREATE TABLE IF NOT EXISTS lesson_daily_check (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    data_conclusao DATE DEFAULT CURRENT_DATE,
    lessons_completed_today INTEGER DEFAULT 1,
    total_time_today INTEGER DEFAULT 0,
    total_xp_today INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, data_conclusao)
);

-- Tabela consolidada de estatísticas do usuário
CREATE TABLE IF NOT EXISTS user_statistics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    licoes_concluidas INTEGER DEFAULT 0,
    tempo_total_seconds INTEGER DEFAULT 0,
    sequencia_atual INTEGER DEFAULT 0,
    maior_sequencia INTEGER DEFAULT 0,
    xp_pontos INTEGER DEFAULT 0,
    nivel_atual INTEGER DEFAULT 1,
    total_sessions INTEGER DEFAULT 0,
    average_accuracy REAL DEFAULT 0.0,
    last_lesson_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Tabela de progresso diário (para gráfico semanal)
CREATE TABLE IF NOT EXISTS daily_progress (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    daily_goal_points INTEGER DEFAULT 100,
    points_earned INTEGER DEFAULT 0,
    lessons_completed INTEGER DEFAULT 0,
    study_time_seconds INTEGER DEFAULT 0,
    completion_percentage REAL GENERATED ALWAYS AS (
        CASE 
            WHEN daily_goal_points > 0 THEN (points_earned::REAL / daily_goal_points::REAL * 100)
            ELSE 0
        END
    ) STORED,
    is_goal_achieved BOOLEAN GENERATED ALWAYS AS (points_earned >= daily_goal_points) STORED,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- =================================================================
-- 2. ÍNDICES PARA PERFORMANCE
-- =================================================================

CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_lesson_id ON user_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_lesson_attempts_user_id ON lesson_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_lesson_attempts_date ON lesson_attempts(date_completed);
CREATE INDEX IF NOT EXISTS idx_lesson_daily_check_user_date ON lesson_daily_check(user_id, data_conclusao);
CREATE INDEX IF NOT EXISTS idx_user_statistics_user_id ON user_statistics(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_progress_user_date ON daily_progress(user_id, date);

-- =================================================================
-- 3. TRIGGERS PARA ATUALIZAÇÃO AUTOMÁTICA
-- =================================================================

-- Função para atualizar campos updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Aplicar trigger em todas as tabelas relevantes
CREATE TRIGGER update_user_progress_updated_at BEFORE UPDATE ON user_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lesson_daily_check_updated_at BEFORE UPDATE ON lesson_daily_check
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_statistics_updated_at BEFORE UPDATE ON user_statistics
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_daily_progress_updated_at BEFORE UPDATE ON daily_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =================================================================
-- 4. FUNÇÃO PRINCIPAL PARA REGISTRAR CONCLUSÃO DE LIÇÃO
-- =================================================================

CREATE OR REPLACE FUNCTION record_lesson_completion_with_daily_progress(
    p_lesson_id INTEGER,
    p_lesson_title TEXT DEFAULT '',
    p_total_time_seconds INTEGER DEFAULT 0,
    p_accuracy_percentage REAL DEFAULT 100.0,
    p_correct_answers INTEGER DEFAULT 0,
    p_total_questions INTEGER DEFAULT 0,
    p_words_learned INTEGER DEFAULT 50
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_xp_earned INTEGER := 100; -- XP padrão por lição
    v_current_streak INTEGER := 0;
    v_is_new_day BOOLEAN := FALSE;
    v_today DATE := CURRENT_DATE;
    v_yesterday DATE := CURRENT_DATE - INTERVAL '1 day';
    result JSON;
BEGIN
    -- Verificar se usuário está autenticado
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    -- 1. REGISTRAR TENTATIVA DA LIÇÃO
    INSERT INTO lesson_attempts (
        user_id,
        lesson_id,
        lesson_title,
        palavras_aprendidas,
        tempo_gasto_seconds,
        acertos,
        total_questions,
        accuracy_percentage,
        xp_earned,
        completed_at,
        date_completed
    ) VALUES (
        v_user_id,
        p_lesson_id,
        p_lesson_title,
        p_words_learned,
        p_total_time_seconds,
        p_correct_answers,
        p_total_questions,
        p_accuracy_percentage,
        v_xp_earned,
        NOW(),
        v_today
    );

    -- 2. ATUALIZAR/CRIAR PROGRESSO DIÁRIO
    INSERT INTO daily_progress (user_id, date, points_earned, lessons_completed, study_time_seconds)
    VALUES (v_user_id, v_today, v_xp_earned, 1, p_total_time_seconds)
    ON CONFLICT (user_id, date)
    DO UPDATE SET
        points_earned = daily_progress.points_earned + v_xp_earned,
        lessons_completed = daily_progress.lessons_completed + 1,
        study_time_seconds = daily_progress.study_time_seconds + p_total_time_seconds,
        updated_at = NOW();

    -- 3. ATUALIZAR/CRIAR CONTROLE DIÁRIO PARA STREAK
    INSERT INTO lesson_daily_check (user_id, data_conclusao, lessons_completed_today, total_time_today, total_xp_today)
    VALUES (v_user_id, v_today, 1, p_total_time_seconds, v_xp_earned)
    ON CONFLICT (user_id, data_conclusao)
    DO UPDATE SET
        lessons_completed_today = lesson_daily_check.lessons_completed_today + 1,
        total_time_today = lesson_daily_check.total_time_today + p_total_time_seconds,
        total_xp_today = lesson_daily_check.total_xp_today + v_xp_earned,
        updated_at = NOW();

    -- 4. CALCULAR SEQUÊNCIA ATUAL
    -- Verificar se há atividade ontem
    IF EXISTS (SELECT 1 FROM lesson_daily_check WHERE user_id = v_user_id AND data_conclusao = v_yesterday) THEN
        -- Continua a sequência
        SELECT COALESCE(
            (SELECT COUNT(*) 
             FROM lesson_daily_check 
             WHERE user_id = v_user_id 
             AND data_conclusao >= v_today - INTERVAL '365 days'
             AND data_conclusao <= v_today
             ORDER BY data_conclusao),
            1
        ) INTO v_current_streak;
    ELSE
        -- Nova sequência ou reinicia
        v_current_streak := 1;
        v_is_new_day := TRUE;
    END IF;

    -- 5. ATUALIZAR ESTATÍSTICAS CONSOLIDADAS DO USUÁRIO
    INSERT INTO user_statistics (
        user_id,
        licoes_concluidas,
        tempo_total_seconds,
        sequencia_atual,
        maior_sequencia,
        xp_pontos,
        nivel_atual,
        total_sessions,
        average_accuracy,
        last_lesson_date
    ) VALUES (
        v_user_id,
        1,
        p_total_time_seconds,
        v_current_streak,
        v_current_streak,
        v_xp_earned,
        1 + (v_xp_earned / 100), -- Nível baseado em XP
        1,
        p_accuracy_percentage,
        v_today
    )
    ON CONFLICT (user_id)
    DO UPDATE SET
        licoes_concluidas = user_statistics.licoes_concluidas + 1,
        tempo_total_seconds = user_statistics.tempo_total_seconds + p_total_time_seconds,
        sequencia_atual = v_current_streak,
        maior_sequencia = GREATEST(user_statistics.maior_sequencia, v_current_streak),
        xp_pontos = user_statistics.xp_pontos + v_xp_earned,
        nivel_atual = 1 + ((user_statistics.xp_pontos + v_xp_earned) / 100),
        total_sessions = user_statistics.total_sessions + 1,
        average_accuracy = (
            (user_statistics.average_accuracy * user_statistics.total_sessions + p_accuracy_percentage) / 
            (user_statistics.total_sessions + 1)
        ),
        last_lesson_date = v_today,
        updated_at = NOW();

    -- 6. RETORNAR DADOS ATUALIZADOS
    SELECT json_build_object(
        'success', true,
        'xp_earned', v_xp_earned,
        'current_streak', v_current_streak,
        'is_new_day', v_is_new_day,
        'total_xp', (SELECT xp_pontos FROM user_statistics WHERE user_id = v_user_id),
        'current_level', (SELECT nivel_atual FROM user_statistics WHERE user_id = v_user_id),
        'total_lessons', (SELECT licoes_concluidas FROM user_statistics WHERE user_id = v_user_id)
    ) INTO result;

    RETURN result;
END;
$$;

-- =================================================================
-- 5. FUNÇÕES AUXILIARES PARA BUSCAR DADOS
-- =================================================================

-- Função para buscar estatísticas do usuário atual
CREATE OR REPLACE FUNCTION get_user_statistics()
RETURNS TABLE (
    lessons_completed INTEGER,
    total_study_time_formatted TEXT,
    current_streak INTEGER,
    total_xp INTEGER,
    current_level INTEGER,
    average_accuracy REAL,
    total_sessions INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_stats RECORD;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    SELECT * FROM user_statistics us WHERE us.user_id = v_user_id INTO v_stats;
    
    IF v_stats IS NULL THEN
        -- Retornar dados padrão se usuário não tem estatísticas ainda
        RETURN QUERY SELECT 0, '0m', 0, 0, 1, 0.0::REAL, 0;
    ELSE
        -- Formatar tempo total
        DECLARE
            v_hours INTEGER;
            v_minutes INTEGER;
            v_time_formatted TEXT;
        BEGIN
            v_hours := v_stats.tempo_total_seconds / 3600;
            v_minutes := (v_stats.tempo_total_seconds % 3600) / 60;
            
            IF v_hours > 0 THEN
                v_time_formatted := v_hours || 'h ' || v_minutes || 'min';
            ELSE
                v_time_formatted := v_minutes || 'min';
            END IF;
            
            RETURN QUERY SELECT 
                v_stats.licoes_concluidas,
                v_time_formatted,
                v_stats.sequencia_atual,
                v_stats.xp_pontos,
                v_stats.nivel_atual,
                v_stats.average_accuracy,
                v_stats.total_sessions;
        END;
    END IF;
END;
$$;

-- Função para buscar progresso diário
CREATE OR REPLACE FUNCTION get_daily_progress()
RETURNS TABLE (
    date DATE,
    daily_goal_points INTEGER,
    points_earned INTEGER,
    lessons_completed INTEGER,
    study_time_seconds INTEGER,
    completion_percentage REAL,
    is_goal_achieved BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    RETURN QUERY
    SELECT 
        dp.date,
        dp.daily_goal_points,
        dp.points_earned,
        dp.lessons_completed,
        dp.study_time_seconds,
        dp.completion_percentage,
        dp.is_goal_achieved
    FROM daily_progress dp
    WHERE dp.user_id = v_user_id 
    AND dp.date = CURRENT_DATE;
    
    -- Se não há dados para hoje, retornar valores padrão
    IF NOT FOUND THEN
        RETURN QUERY
        SELECT 
            CURRENT_DATE as date,
            100 as daily_goal_points,
            0 as points_earned,
            0 as lessons_completed,
            0 as study_time_seconds,
            0.0 as completion_percentage,
            false as is_goal_achieved;
    END IF;
END;
$$;

-- Função para buscar dados do gráfico semanal
CREATE OR REPLACE FUNCTION get_weekly_progress_chart()
RETURNS TABLE (
    day_name TEXT,
    day_date TEXT,
    minutes_studied INTEGER,
    is_completed BOOLEAN,
    completion_percentage REAL
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    week_start DATE;
    current_day DATE;
    day_names TEXT[] := ARRAY['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    i INTEGER;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    -- Calcular início da semana (Domingo)
    week_start := CURRENT_DATE - INTERVAL '1 day' * EXTRACT(DOW FROM CURRENT_DATE)::INTEGER;
    
    -- Gerar dados para cada dia da semana
    FOR i IN 0..6 LOOP
        current_day := week_start + (i || ' days')::INTERVAL;
        
        SELECT 
            day_names[i + 1],
            TO_CHAR(current_day, 'DD/MM'),
            COALESCE(dp.study_time_seconds / 60, 0),
            COALESCE(dp.is_goal_achieved, FALSE),
            COALESCE(dp.completion_percentage, 0)
        INTO 
            day_name,
            day_date,
            minutes_studied,
            is_completed,
            completion_percentage
        FROM daily_progress dp
        WHERE dp.user_id = v_user_id
        AND dp.date = current_day;
        
        -- Se não há dados para este dia, retornar valores padrão
        IF day_name IS NULL THEN
            day_name := day_names[i + 1];
            day_date := TO_CHAR(current_day, 'DD/MM');
            minutes_studied := 0;
            is_completed := FALSE;
            completion_percentage := 0;
        END IF;
        
        RETURN NEXT;
    END LOOP;
END;
$$;

-- Função para buscar estatísticas semanais
CREATE OR REPLACE FUNCTION get_weekly_statistics()
RETURNS TABLE (
    total_lessons INTEGER,
    total_time_formatted TEXT,
    total_points INTEGER,
    average_daily_completion REAL,
    days_with_activity INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    week_start DATE;
    week_end DATE;
    v_total_seconds INTEGER;
    v_hours INTEGER;
    v_minutes INTEGER;
    v_time_formatted TEXT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    -- Calcular início e fim da semana
    week_start := CURRENT_DATE - INTERVAL '1 day' * EXTRACT(DOW FROM CURRENT_DATE)::INTEGER;
    week_end := week_start + INTERVAL '6 days';
    
    -- Buscar dados da semana
    SELECT 
        COALESCE(SUM(dp.lessons_completed), 0),
        COALESCE(SUM(dp.study_time_seconds), 0),
        COALESCE(SUM(dp.points_earned), 0),
        COALESCE(AVG(dp.completion_percentage), 0),
        COUNT(CASE WHEN dp.lessons_completed > 0 THEN 1 END)
    INTO 
        total_lessons,
        v_total_seconds,
        total_points,
        average_daily_completion,
        days_with_activity
    FROM daily_progress dp
    WHERE dp.user_id = v_user_id
    AND dp.date BETWEEN week_start AND week_end;
    
    -- Formatar tempo total
    v_hours := v_total_seconds / 3600;
    v_minutes := (v_total_seconds % 3600) / 60;
    
    IF v_hours > 0 THEN
        v_time_formatted := v_hours || 'h ' || v_minutes || 'min';
    ELSE
        v_time_formatted := v_minutes || 'min';
    END IF;
    
    RETURN QUERY SELECT 
        COALESCE(total_lessons, 0),
        COALESCE(v_time_formatted, '0min'),
        COALESCE(total_points, 0),
        COALESCE(average_daily_completion, 0.0),
        COALESCE(days_with_activity, 0);
END;
$$;

-- =================================================================
-- 6. POLÍTICAS RLS (ROW LEVEL SECURITY)
-- =================================================================

-- Habilitar RLS em todas as tabelas
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_daily_check ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_progress ENABLE ROW LEVEL SECURITY;

-- Políticas para user_progress
DROP POLICY IF EXISTS "Users can manage own progress" ON user_progress;
CREATE POLICY "Users can manage own progress" ON user_progress
    FOR ALL USING (auth.uid() = user_id);

-- Políticas para lesson_attempts
DROP POLICY IF EXISTS "Users can manage own attempts" ON lesson_attempts;
CREATE POLICY "Users can manage own attempts" ON lesson_attempts
    FOR ALL USING (auth.uid() = user_id);

-- Políticas para lesson_daily_check
DROP POLICY IF EXISTS "Users can manage own daily check" ON lesson_daily_check;
CREATE POLICY "Users can manage own daily check" ON lesson_daily_check
    FOR ALL USING (auth.uid() = user_id);

-- Políticas para user_statistics
DROP POLICY IF EXISTS "Users can manage own statistics" ON user_statistics;
CREATE POLICY "Users can manage own statistics" ON user_statistics
    FOR ALL USING (auth.uid() = user_id);

-- Políticas para daily_progress
DROP POLICY IF EXISTS "Users can manage own daily progress" ON daily_progress;
CREATE POLICY "Users can manage own daily progress" ON daily_progress
    FOR ALL USING (auth.uid() = user_id);

-- =================================================================
-- 7. PERMISSÕES PARA FUNÇÕES
-- =================================================================

-- Conceder permissões para usuários autenticados
GRANT EXECUTE ON FUNCTION record_lesson_completion_with_daily_progress TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_statistics TO authenticated;
GRANT EXECUTE ON FUNCTION get_daily_progress TO authenticated;
GRANT EXECUTE ON FUNCTION get_weekly_progress_chart TO authenticated;
GRANT EXECUTE ON FUNCTION get_weekly_statistics TO authenticated;

-- =================================================================
-- 8. TRIGGER PARA INICIALIZAR USUÁRIO
-- =================================================================

-- Função para inicializar dados quando usuário é criado
CREATE OR REPLACE FUNCTION init_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Criar estatísticas iniciais para o novo usuário
    INSERT INTO user_statistics (user_id) VALUES (NEW.id);
    
    RETURN NEW;
END;
$$;

-- Trigger para executar quando novo usuário é criado
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION init_new_user();

-- =================================================================
-- FIM DA CONFIGURAÇÃO
-- =================================================================

-- Mensagem de sucesso
DO $$
BEGIN
    RAISE NOTICE '✅ Banco de dados configurado com sucesso!';
    RAISE NOTICE '📊 Tabelas criadas: user_progress, lesson_attempts, lesson_daily_check, user_statistics, daily_progress';
    RAISE NOTICE '🔧 Funções criadas: record_lesson_completion_with_daily_progress, get_user_statistics, get_daily_progress, get_weekly_progress_chart, get_weekly_statistics';
    RAISE NOTICE '🔒 RLS configurado para multi-tenant';
    RAISE NOTICE '🚀 Sistema pronto para uso!';
END $$; 