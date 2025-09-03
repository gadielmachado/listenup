-- Tabela para metas e progresso diário
CREATE TABLE daily_progress (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    daily_goal_points INTEGER DEFAULT 800, -- Meta diária padrão: 1 lição = 800 pontos
    points_earned INTEGER DEFAULT 0,
    lessons_completed INTEGER DEFAULT 0,
    study_time_seconds INTEGER DEFAULT 0,
    completion_percentage REAL GENERATED ALWAYS AS (
        CASE 
            WHEN daily_goal_points > 0 THEN (points_earned::REAL / daily_goal_points::REAL * 100)
            ELSE 0
        END
    ) STORED,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- Índices para performance
CREATE INDEX idx_daily_progress_user_id ON daily_progress(user_id);
CREATE INDEX idx_daily_progress_date ON daily_progress(date);
CREATE INDEX idx_daily_progress_user_date ON daily_progress(user_id, date);

-- RLS para segurança
ALTER TABLE daily_progress ENABLE ROW LEVEL SECURITY;

-- Política RLS
CREATE POLICY "Users can view own daily progress" ON daily_progress
    FOR ALL USING (auth.uid() = user_id);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_daily_progress_updated_at BEFORE UPDATE ON daily_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Função para atualizar progresso diário
CREATE OR REPLACE FUNCTION update_daily_progress(
    p_user_id UUID,
    p_points_earned INTEGER,
    p_study_time_seconds INTEGER DEFAULT 0
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO daily_progress (user_id, date, points_earned, lessons_completed, study_time_seconds)
    VALUES (p_user_id, CURRENT_DATE, p_points_earned, 1, p_study_time_seconds)
    ON CONFLICT (user_id, date)
    DO UPDATE SET 
        points_earned = daily_progress.points_earned + p_points_earned,
        lessons_completed = daily_progress.lessons_completed + 1,
        study_time_seconds = daily_progress.study_time_seconds + p_study_time_seconds,
        updated_at = NOW();
END;
$$;

-- Função para obter progresso diário atual
CREATE OR REPLACE FUNCTION get_daily_progress(p_user_id UUID DEFAULT auth.uid())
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
BEGIN
    RETURN QUERY
    SELECT 
        dp.date,
        dp.daily_goal_points,
        dp.points_earned,
        dp.lessons_completed,
        dp.study_time_seconds,
        dp.completion_percentage,
        (dp.points_earned >= dp.daily_goal_points) as is_goal_achieved
    FROM daily_progress dp
    WHERE dp.user_id = p_user_id 
    AND dp.date = CURRENT_DATE;
    
    -- Se não existe registro para hoje, retorna valores padrão
    IF NOT FOUND THEN
        RETURN QUERY
        SELECT 
            CURRENT_DATE as date,
            800 as daily_goal_points,
            0 as points_earned,
            0 as lessons_completed,
            0 as study_time_seconds,
            0.0 as completion_percentage,
            false as is_goal_achieved;
    END IF;
END;
$$;

-- Função para obter estatísticas da semana
CREATE OR REPLACE FUNCTION get_weekly_statistics(p_user_id UUID DEFAULT auth.uid())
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
    week_start DATE;
    total_seconds INTEGER;
    hours INTEGER;
    minutes INTEGER;
BEGIN
    -- Calcular o início da semana (domingo)
    week_start := DATE_TRUNC('week', CURRENT_DATE)::DATE;
    
    -- Buscar dados da semana
    SELECT 
        COALESCE(SUM(dp.lessons_completed), 0),
        COALESCE(SUM(dp.study_time_seconds), 0),
        COALESCE(SUM(dp.points_earned), 0),
        COALESCE(AVG(dp.completion_percentage), 0),
        COUNT(CASE WHEN dp.points_earned > 0 THEN 1 END)
    INTO 
        total_lessons,
        total_seconds,
        total_points,
        average_daily_completion,
        days_with_activity
    FROM daily_progress dp
    WHERE dp.user_id = p_user_id 
    AND dp.date >= week_start 
    AND dp.date <= CURRENT_DATE;
    
    -- Formatar tempo (converter segundos para "Xh Ym")
    hours := total_seconds / 3600;
    minutes := (total_seconds % 3600) / 60;
    
    IF hours > 0 THEN
        total_time_formatted := hours || 'h ' || minutes || 'm';
    ELSE
        total_time_formatted := minutes || 'm';
    END IF;
    
    RETURN QUERY
    SELECT 
        total_lessons,
        total_time_formatted,
        total_points,
        average_daily_completion,
        days_with_activity;
END;
$$;

-- Função para obter progresso semanal detalhado (para o gráfico)
CREATE OR REPLACE FUNCTION get_weekly_progress_chart(p_user_id UUID DEFAULT auth.uid())
RETURNS TABLE (
    day_name TEXT,
    day_date DATE,
    minutes_studied INTEGER,
    is_completed BOOLEAN,
    completion_percentage REAL
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    week_start DATE;
    day_record RECORD;
BEGIN
    -- Calcular o início da semana (domingo)
    week_start := DATE_TRUNC('week', CURRENT_DATE)::DATE;
    
    -- Gerar os 7 dias da semana
    FOR i IN 0..6 LOOP
        SELECT 
            week_start + i as day_date,
            CASE i
                WHEN 0 THEN 'Dom'
                WHEN 1 THEN 'Seg'
                WHEN 2 THEN 'Ter'
                WHEN 3 THEN 'Qua'
                WHEN 4 THEN 'Qui'
                WHEN 5 THEN 'Sex'
                WHEN 6 THEN 'Sáb'
            END as day_name
        INTO day_record;
        
        -- Buscar dados do dia específico
        SELECT 
            day_record.day_name,
            day_record.day_date,
            COALESCE(dp.study_time_seconds / 60, 0),
            COALESCE(dp.completion_percentage >= 100, false),
            COALESCE(dp.completion_percentage, 0)
        INTO 
            day_name,
            day_date,
            minutes_studied,
            is_completed,
            completion_percentage
        FROM daily_progress dp
        WHERE dp.user_id = p_user_id 
        AND dp.date = day_record.day_date;
        
        -- Se não encontrou dados, usar valores padrão
        IF NOT FOUND THEN
            day_name := day_record.day_name;
            day_date := day_record.day_date;
            minutes_studied := 0;
            is_completed := false;
            completion_percentage := 0;
        END IF;
        
        RETURN NEXT;
    END LOOP;
END;
$$;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION update_daily_progress(UUID, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_daily_progress(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_weekly_statistics(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_weekly_progress_chart(UUID) TO authenticated;

-- Atualizar a função de conclusão de lição para incluir progresso diário
CREATE OR REPLACE FUNCTION record_lesson_completion_with_daily_progress(
    p_user_id UUID,
    p_lesson_id INTEGER,
    p_total_time_seconds INTEGER,
    p_accuracy_percentage REAL,
    p_correct_answers INTEGER,
    p_total_questions INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    points_earned INTEGER := 800; -- Cada lição vale 800 pontos
BEGIN
    -- 1. Inserir estatísticas da lição
    INSERT INTO lesson_statistics (
        user_id,
        lesson_id,
        total_time_seconds,
        accuracy_percentage,
        points_earned,
        correct_answers,
        total_questions
    ) VALUES (
        p_user_id,
        p_lesson_id,
        p_total_time_seconds,
        p_accuracy_percentage,
        points_earned,
        p_correct_answers,
        p_total_questions
    );
    
    -- 2. Atualizar XP do usuário
    INSERT INTO user_xp (user_id, total_xp, lessons_completed, total_study_time_seconds)
    VALUES (p_user_id, points_earned, 1, p_total_time_seconds)
    ON CONFLICT (user_id)
    DO UPDATE SET 
        total_xp = user_xp.total_xp + points_earned,
        lessons_completed = user_xp.lessons_completed + 1,
        total_study_time_seconds = user_xp.total_study_time_seconds + p_total_time_seconds,
        updated_at = NOW();
    
    -- 3. Atualizar progresso diário
    PERFORM update_daily_progress(p_user_id, points_earned, p_total_time_seconds);
    
    -- 4. Marcar progresso da lição como completo
    INSERT INTO user_progress (user_id, lesson_id, completion_percentage, is_completed, accuracy_percentage, time_spent_seconds)
    VALUES (p_user_id, p_lesson_id, 100, true, p_accuracy_percentage, p_total_time_seconds)
    ON CONFLICT (user_id, lesson_id, track_id)
    DO UPDATE SET 
        completion_percentage = 100,
        is_completed = true,
        accuracy_percentage = p_accuracy_percentage,
        time_spent_seconds = EXCLUDED.time_spent_seconds,
        updated_at = NOW();
END;
$$;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION record_lesson_completion_with_daily_progress(UUID, INTEGER, INTEGER, REAL, INTEGER, INTEGER) TO authenticated; 