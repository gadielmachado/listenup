-- =================================================================
-- CORREÇÃO COMPLETA: TIMEZONE E SINCRONIZAÇÃO DE SEQUÊNCIA
-- Execute este script no Supabase para corrigir os problemas:
-- 1. Timezone incorreto (quinta à noite marcando como sexta)
-- 2. Sequência atual não sincronizada com progresso semanal
-- =================================================================

-- CONFIGURAR TIMEZONE PARA AMÉRICA/SÃO PAULO (BRASIL)
SET timezone = 'America/Sao_Paulo';

-- 1. CRIAR FUNÇÃO PARA OBTER DATA LOCAL DO BRASIL
CREATE OR REPLACE FUNCTION get_brazil_date()
RETURNS DATE
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN (NOW() AT TIME ZONE 'America/Sao_Paulo')::DATE;
END;
$$;

-- 2. CORRIGIR FUNÇÃO PRINCIPAL DE CONCLUSÃO COM TIMEZONE BRASILEIRO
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
    v_xp_earned INTEGER;
    v_current_streak INTEGER := 0;
    v_is_new_day BOOLEAN := FALSE;
    v_today DATE := get_brazil_date(); -- CORRIGIDO: Usar timezone do Brasil
    v_yesterday DATE := get_brazil_date() - INTERVAL '1 day';
    v_consecutive_days INTEGER := 0;
    result JSON;
BEGIN
    -- Verificar autenticação
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    -- Calcular XP baseado na performance (incluindo correções)
    IF p_accuracy_percentage >= 100 THEN
        v_xp_earned := 100; -- XP máximo para 100% (incluindo quem corrigiu erros)
    ELSIF p_accuracy_percentage >= 80 THEN
        v_xp_earned := 75;  -- XP bom para 80%+
    ELSIF p_accuracy_percentage >= 60 THEN
        v_xp_earned := 50;  -- XP médio para 60%+
    ELSIF p_accuracy_percentage >= 40 THEN
        v_xp_earned := 25;  -- XP baixo para 40%+
    ELSE
        v_xp_earned := 10;  -- XP mínimo para menos de 40%
    END IF;

    -- Log para debug do timezone
    RAISE NOTICE 'TIMEZONE DEBUG: NOW()=%, Timezone=%, Brazil Date=%, UTC Date=%', 
        NOW(), current_setting('timezone'), v_today, CURRENT_DATE;

    -- 1. REGISTRAR TENTATIVA DA LIÇÃO (com data brasileira)
    INSERT INTO lesson_attempts (
        user_id, lesson_id, lesson_title, palavras_aprendidas,
        tempo_gasto_seconds, acertos, total_questions, accuracy_percentage,
        xp_earned, completed_at, date_completed
    ) VALUES (
        v_user_id, p_lesson_id, p_lesson_title, p_words_learned,
        p_total_time_seconds, p_correct_answers, p_total_questions, p_accuracy_percentage,
        v_xp_earned, NOW() AT TIME ZONE 'America/Sao_Paulo', v_today
    );

    -- 2. ATUALIZAR PROGRESSO DIÁRIO (com data brasileira)
    INSERT INTO daily_progress (user_id, date, points_earned, lessons_completed, study_time_seconds)
    VALUES (v_user_id, v_today, v_xp_earned, 1, p_total_time_seconds)
    ON CONFLICT (user_id, date)
    DO UPDATE SET
        points_earned = daily_progress.points_earned + v_xp_earned,
        lessons_completed = daily_progress.lessons_completed + 1,
        study_time_seconds = daily_progress.study_time_seconds + p_total_time_seconds,
        updated_at = NOW() AT TIME ZONE 'America/Sao_Paulo';
    
    -- Log para debug da ofensiva semanal
    RAISE NOTICE 'Progresso diário atualizado: user=%, date=%, lessons=%, xp=%', 
        v_user_id, v_today, 1, v_xp_earned;

    -- 3. ATUALIZAR CONTROLE DIÁRIO PARA STREAK (com data brasileira)
    INSERT INTO lesson_daily_check (user_id, data_conclusao, lessons_completed_today, total_time_today, total_xp_today)
    VALUES (v_user_id, v_today, 1, p_total_time_seconds, v_xp_earned)
    ON CONFLICT (user_id, data_conclusao)
    DO UPDATE SET
        lessons_completed_today = lesson_daily_check.lessons_completed_today + 1,
        total_time_today = lesson_daily_check.total_time_today + p_total_time_seconds,
        total_xp_today = lesson_daily_check.total_xp_today + v_xp_earned,
        updated_at = NOW() AT TIME ZONE 'America/Sao_Paulo';

    -- 4. CALCULAR SEQUÊNCIA ATUAL (CORRIGIDO: Usar mesma lógica do progresso semanal)
    -- NOVA LÓGICA: Baseada nos mesmos dados da tabela daily_progress
    SELECT COUNT(*) INTO v_current_streak
    FROM (
        SELECT dp.date
        FROM daily_progress dp
        WHERE dp.user_id = v_user_id 
        AND dp.lessons_completed > 0
        AND dp.date <= v_today
        ORDER BY dp.date DESC
        LIMIT 365 -- Limitar busca a 1 ano para performance
    ) AS consecutive_check
    WHERE consecutive_check.date = v_today - (ROW_NUMBER() OVER (ORDER BY consecutive_check.date DESC) - 1)::INTEGER;

    v_current_streak := COALESCE(v_current_streak, 0);
    
    -- Se hoje tem lição mas streak ainda é 0, definir como 1
    IF v_current_streak = 0 AND EXISTS (
        SELECT 1 FROM daily_progress 
        WHERE user_id = v_user_id AND date = v_today AND lessons_completed > 0
    ) THEN
        v_current_streak := 1;
    END IF;

    -- Log para debug da sequência
    RAISE NOTICE 'STREAK CALCULATION: current_streak=%, today_lessons=%', 
        v_current_streak, 
        (SELECT lessons_completed FROM daily_progress WHERE user_id = v_user_id AND date = v_today);

    -- 5. ATUALIZAR ESTATÍSTICAS CONSOLIDADAS
    INSERT INTO user_statistics (
        user_id, licoes_concluidas, tempo_total_seconds, sequencia_atual,
        maior_sequencia, xp_pontos, nivel_atual, total_sessions,
        average_accuracy, last_lesson_date
    ) VALUES (
        v_user_id, 1, p_total_time_seconds, v_current_streak,
        v_current_streak, v_xp_earned, 1 + (v_xp_earned / 100),
        1, p_accuracy_percentage, v_today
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
        updated_at = NOW() AT TIME ZONE 'America/Sao_Paulo';

    -- 6. RETORNAR RESULTADO
    SELECT json_build_object(
        'success', true,
        'xp_earned', v_xp_earned,
        'current_streak', v_current_streak,
        'is_new_day', v_is_new_day,
        'total_xp', (SELECT xp_pontos FROM user_statistics WHERE user_id = v_user_id),
        'current_level', (SELECT nivel_atual FROM user_statistics WHERE user_id = v_user_id),
        'total_lessons', (SELECT licoes_concluidas FROM user_statistics WHERE user_id = v_user_id),
        'brazil_date', v_today,
        'utc_date', CURRENT_DATE
    ) INTO result;

    RETURN result;
END;
$$;

-- 3. CORRIGIR FUNÇÃO DO PROGRESSO SEMANAL (usar timezone brasileiro)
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
    lessons_done INTEGER;
    v_today DATE := get_brazil_date(); -- CORRIGIDO: Usar timezone do Brasil
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    -- Calcular início da semana usando timezone brasileiro
    week_start := v_today - INTERVAL '1 day' * EXTRACT(DOW FROM v_today)::INTEGER;
    
    FOR i IN 0..6 LOOP
        current_day := week_start + (i || ' days')::INTERVAL;
        
        -- Buscar dados do dia específico
        SELECT COALESCE(dp.lessons_completed, 0),
               COALESCE(dp.study_time_seconds / 60, 0),
               COALESCE(dp.completion_percentage, 0)
        INTO lessons_done, minutes_studied, completion_percentage
        FROM daily_progress dp
        WHERE dp.user_id = v_user_id AND dp.date = current_day;
        
        -- Definir valores para retorno
        day_name := day_names[i + 1];
        day_date := TO_CHAR(current_day, 'DD/MM');
        
        -- CORRIGIDO: is_completed baseado em ter feito pelo menos 1 lição
        is_completed := COALESCE(lessons_done, 0) > 0;
        
        -- Se não encontrou dados, usar valores padrão
        IF lessons_done IS NULL THEN
            minutes_studied := 0;
            completion_percentage := 0;
        END IF;
        
        RETURN NEXT;
    END LOOP;
END;
$$;

-- 4. CORRIGIR FUNÇÃO DO PROGRESSO DIÁRIO (usar timezone brasileiro)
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
    v_today DATE := get_brazil_date(); -- CORRIGIDO: Usar timezone do Brasil
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    RETURN QUERY
    SELECT dp.date, dp.daily_goal_points, dp.points_earned, dp.lessons_completed,
           dp.study_time_seconds, dp.completion_percentage, dp.is_goal_achieved
    FROM daily_progress dp
    WHERE dp.user_id = v_user_id AND dp.date = v_today;
    
    IF NOT FOUND THEN
        RETURN QUERY
        SELECT v_today, 50, 0, 0, 0, 0.0::REAL, false;
    END IF;
END;
$$;

-- 5. FUNÇÃO PARA RECALCULAR SEQUÊNCIA ATUAL (para corrigir dados existentes)
CREATE OR REPLACE FUNCTION recalculate_current_streak_for_user(p_user_id UUID DEFAULT auth.uid())
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_current_streak INTEGER := 0;
    v_today DATE := get_brazil_date();
BEGIN
    -- Calcular sequência baseada nos dados de daily_progress
    SELECT COUNT(*) INTO v_current_streak
    FROM (
        SELECT dp.date
        FROM daily_progress dp
        WHERE dp.user_id = p_user_id 
        AND dp.lessons_completed > 0
        AND dp.date <= v_today
        ORDER BY dp.date DESC
        LIMIT 365
    ) AS consecutive_check
    WHERE consecutive_check.date = v_today - (ROW_NUMBER() OVER (ORDER BY consecutive_check.date DESC) - 1)::INTEGER;

    v_current_streak := COALESCE(v_current_streak, 0);
    
    -- Se hoje tem lição mas streak ainda é 0, definir como 1
    IF v_current_streak = 0 AND EXISTS (
        SELECT 1 FROM daily_progress 
        WHERE user_id = p_user_id AND date = v_today AND lessons_completed > 0
    ) THEN
        v_current_streak := 1;
    END IF;

    -- Atualizar na tabela user_statistics
    UPDATE user_statistics 
    SET sequencia_atual = v_current_streak,
        maior_sequencia = GREATEST(maior_sequencia, v_current_streak),
        updated_at = NOW() AT TIME ZONE 'America/Sao_Paulo'
    WHERE user_id = p_user_id;

    RAISE NOTICE 'Sequência recalculada para usuário %: % dias', p_user_id, v_current_streak;
    
    RETURN v_current_streak;
END;
$$;

-- 6. CONCEDER PERMISSÕES
GRANT EXECUTE ON FUNCTION get_brazil_date() TO authenticated;
GRANT EXECUTE ON FUNCTION record_lesson_completion_with_daily_progress(INTEGER, TEXT, INTEGER, REAL, INTEGER, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_weekly_progress_chart() TO authenticated;
GRANT EXECUTE ON FUNCTION get_daily_progress() TO authenticated;
GRANT EXECUTE ON FUNCTION recalculate_current_streak_for_user(UUID) TO authenticated;

-- 7. EXECUTAR RECÁLCULO PARA TODOS OS USUÁRIOS (CORRIGIR DADOS EXISTENTES)
DO $$
DECLARE
    user_record RECORD;
    recalculated_streak INTEGER;
BEGIN
    -- Recalcular para todos os usuários que tem estatísticas
    FOR user_record IN 
        SELECT DISTINCT user_id FROM user_statistics
    LOOP
        SELECT recalculate_current_streak_for_user(user_record.user_id) INTO recalculated_streak;
        RAISE NOTICE 'Usuário %: sequência corrigida para % dias', user_record.user_id, recalculated_streak;
    END LOOP;
    
    RAISE NOTICE '✅ RECÁLCULO COMPLETO!';
END $$;

-- =================================================================
-- RELATÓRIO FINAL
-- =================================================================

DO $$
BEGIN
    RAISE NOTICE '=================================================================';
    RAISE NOTICE '✅ CORREÇÃO APLICADA COM SUCESSO!';
    RAISE NOTICE '=================================================================';
    RAISE NOTICE '🌎 TIMEZONE: Configurado para America/Sao_Paulo (Brasil)';
    RAISE NOTICE '📅 DATAS: Agora usando horário brasileiro em todas as funções';
    RAISE NOTICE '🔄 SEQUÊNCIA: Lógica sincronizada com progresso semanal';
    RAISE NOTICE '🎯 PROBLEMA 1: Quinta à noite não marcará mais como sexta';
    RAISE NOTICE '🎯 PROBLEMA 2: Sequência atual agora sincronizada com progresso semanal';
    RAISE NOTICE '📊 DADOS: Sequências recalculadas para todos os usuários';
    RAISE NOTICE '=================================================================';
    RAISE NOTICE '🚀 TESTE FAZENDO UMA LIÇÃO AGORA!';
    RAISE NOTICE 'Para debug: SELECT get_brazil_date(), CURRENT_DATE;';
    RAISE NOTICE '=================================================================';
END $$; 