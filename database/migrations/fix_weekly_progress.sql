-- =================================================================
-- CORREÇÃO DO SISTEMA DE OFENSIVA SEMANAL - EXECUTE NO SUPABASE
-- =================================================================

-- 1. CORRIGIR A FUNÇÃO get_weekly_progress_chart PARA DETECTAR LIÇÕES FEITAS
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
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    week_start := CURRENT_DATE - INTERVAL '1 day' * EXTRACT(DOW FROM CURRENT_DATE)::INTEGER;
    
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

-- 2. ATUALIZAR META DIÁRIA PADRÃO PARA FACILITAR STREAK (OPCIONAL)
-- Reduzir meta de 100 para 50 pontos para facilitar conquista diária
UPDATE daily_progress 
SET daily_goal_points = 50 
WHERE daily_goal_points = 100;

-- 3. ADICIONAR DEBUG À FUNÇÃO DE REGISTRO DE LIÇÃO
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
    v_xp_earned INTEGER; -- XP calculado baseado na performance
    v_current_streak INTEGER := 0;
    v_is_new_day BOOLEAN := FALSE;
    v_today DATE := CURRENT_DATE;
    v_yesterday DATE := CURRENT_DATE - INTERVAL '1 day';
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

    -- 1. REGISTRAR TENTATIVA DA LIÇÃO
    INSERT INTO lesson_attempts (
        user_id, lesson_id, lesson_title, palavras_aprendidas,
        tempo_gasto_seconds, acertos, total_questions, accuracy_percentage,
        xp_earned, completed_at, date_completed
    ) VALUES (
        v_user_id, p_lesson_id, p_lesson_title, p_words_learned,
        p_total_time_seconds, p_correct_answers, p_total_questions, p_accuracy_percentage,
        v_xp_earned, NOW(), v_today
    );

    -- 2. ATUALIZAR PROGRESSO DIÁRIO (CORRIGIDO PARA OFENSIVA SEMANAL)
    INSERT INTO daily_progress (user_id, date, points_earned, lessons_completed, study_time_seconds)
    VALUES (v_user_id, v_today, v_xp_earned, 1, p_total_time_seconds)
    ON CONFLICT (user_id, date)
    DO UPDATE SET
        points_earned = daily_progress.points_earned + v_xp_earned,
        lessons_completed = daily_progress.lessons_completed + 1,
        study_time_seconds = daily_progress.study_time_seconds + p_total_time_seconds,
        updated_at = NOW();
    
    -- Log para debug da ofensiva semanal
    RAISE NOTICE 'Progresso diário atualizado: user=%, date=%, lessons=%, xp=%', 
        v_user_id, v_today, 1, v_xp_earned;

    -- 3. ATUALIZAR CONTROLE DIÁRIO PARA STREAK
    INSERT INTO lesson_daily_check (user_id, data_conclusao, lessons_completed_today, total_time_today, total_xp_today)
    VALUES (v_user_id, v_today, 1, p_total_time_seconds, v_xp_earned)
    ON CONFLICT (user_id, data_conclusao)
    DO UPDATE SET
        lessons_completed_today = lesson_daily_check.lessons_completed_today + 1,
        total_time_today = lesson_daily_check.total_time_today + p_total_time_seconds,
        total_xp_today = lesson_daily_check.total_xp_today + v_xp_earned,
        updated_at = NOW();

    -- 4. CALCULAR SEQUÊNCIA ATUAL (STREAK)
    -- Contar dias consecutivos até hoje
    WITH consecutive_days AS (
        SELECT data_conclusao
        FROM lesson_daily_check 
        WHERE user_id = v_user_id 
        AND data_conclusao <= v_today
        ORDER BY data_conclusao DESC
    ),
    gaps AS (
        SELECT data_conclusao,
               data_conclusao - ROW_NUMBER() OVER (ORDER BY data_conclusao DESC)::INTEGER as grp
        FROM consecutive_days
    )
    SELECT COUNT(*) INTO v_current_streak
    FROM gaps 
    WHERE grp = (SELECT grp FROM gaps LIMIT 1);

    v_current_streak := COALESCE(v_current_streak, 1);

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
        updated_at = NOW();

    -- 6. RETORNAR RESULTADO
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

-- 4. CONCEDER PERMISSÕES
GRANT EXECUTE ON FUNCTION record_lesson_completion_with_daily_progress TO authenticated;
GRANT EXECUTE ON FUNCTION get_weekly_progress_chart TO authenticated;

-- =================================================================
-- TESTE DO SISTEMA (OPCIONAL - DESCOMENTE PARA TESTAR)
-- =================================================================

-- Para testar se está funcionando, descomente as linhas abaixo:
-- SELECT * FROM get_weekly_progress_chart();
-- SELECT * FROM daily_progress WHERE user_id = auth.uid() ORDER BY date DESC LIMIT 7;

DO $$
BEGIN
    RAISE NOTICE '✅ CORREÇÃO DA OFENSIVA SEMANAL APLICADA!';
    RAISE NOTICE '🎯 Agora quando você fizer uma lição, aparecerá check na ofensiva semanal';
    RAISE NOTICE '📊 A função get_weekly_progress_chart foi corrigida';
    RAISE NOTICE '🔧 is_completed agora baseado em lessons_completed > 0';
    RAISE NOTICE '📈 Meta diária reduzida para 50 pontos (mais fácil de atingir)';
    RAISE NOTICE '🚀 TESTE FAZENDO UMA LIÇÃO AGORA!';
END $$; 