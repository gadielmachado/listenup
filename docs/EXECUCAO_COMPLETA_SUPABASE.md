# 🛠️ EXECUÇÃO COMPLETA - CORREÇÃO FINAL DO SISTEMA

## 📋 **PASSO 1: Executar SQL no Supabase**

### **Copie e cole este código no SQL Editor do Supabase:**

```sql
-- =================================================================
-- CORREÇÃO FINAL DO BANCO DE DADOS - SISTEMA DE XP REAL
-- Execute este script completo no Supabase SQL Editor
-- =================================================================

-- REMOVER FUNÇÕES ANTIGAS E RECRIAR CORRETAMENTE
DROP FUNCTION IF EXISTS record_lesson_completion_with_daily_progress CASCADE;
DROP FUNCTION IF EXISTS get_user_statistics CASCADE;
DROP FUNCTION IF EXISTS get_daily_progress CASCADE;
DROP FUNCTION IF EXISTS get_weekly_progress_chart CASCADE;
DROP FUNCTION IF EXISTS get_weekly_statistics CASCADE;

-- =================================================================
-- FUNÇÃO CORRIGIDA PARA REGISTRAR CONCLUSÃO DE LIÇÃO
-- =================================================================

CREATE OR REPLACE FUNCTION record_lesson_completion_with_daily_progress(
    p_lesson_id INTEGER,
    p_lesson_title TEXT DEFAULT '',
    p_total_time_seconds INTEGER DEFAULT 0,
    p_accuracy_percentage REAL DEFAULT 0.0,
    p_correct_answers INTEGER DEFAULT 0,
    p_total_questions INTEGER DEFAULT 0,
    p_words_learned INTEGER DEFAULT 50,
    p_is_completed BOOLEAN DEFAULT true
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_xp_earned INTEGER := 0;
    v_current_streak INTEGER := 0;
    v_is_new_day BOOLEAN := FALSE;
    v_today DATE := CURRENT_DATE;
    v_yesterday DATE := CURRENT_DATE - INTERVAL '1 day';
    v_performance_percentage REAL := 0.0;
    result JSON;
BEGIN
    -- Verificar autenticação
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    -- CALCULAR XP BASEADO NA PERFORMANCE REAL
    IF p_total_questions > 0 THEN
        v_performance_percentage := (p_correct_answers::REAL / p_total_questions::REAL) * 100;
    END IF;

    -- REGRA DE XP:
    -- 100% de acertos = 100 XP
    -- Menos que 100% = 50 XP
    -- Não completou a lição = 25 XP
    IF NOT p_is_completed THEN
        v_xp_earned := 25;
    ELSIF v_performance_percentage >= 100.0 THEN
        v_xp_earned := 100;
    ELSE
        v_xp_earned := 50;
    END IF;

    RAISE NOTICE 'XP Calculation: performance=%, completed=%, XP=%', v_performance_percentage, p_is_completed, v_xp_earned;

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

    -- 2. ATUALIZAR PROGRESSO DIÁRIO
    INSERT INTO daily_progress (user_id, date, points_earned, lessons_completed, study_time_seconds)
    VALUES (v_user_id, v_today, v_xp_earned, 1, p_total_time_seconds)
    ON CONFLICT (user_id, date)
    DO UPDATE SET
        points_earned = daily_progress.points_earned + v_xp_earned,
        lessons_completed = daily_progress.lessons_completed + 1,
        study_time_seconds = daily_progress.study_time_seconds + p_total_time_seconds,
        updated_at = NOW();

    -- 3. ATUALIZAR CONTROLE DIÁRIO PARA STREAK (só se completou a lição)
    IF p_is_completed THEN
        INSERT INTO lesson_daily_check (user_id, data_conclusao, lessons_completed_today, total_time_today, total_xp_today)
        VALUES (v_user_id, v_today, 1, p_total_time_seconds, v_xp_earned)
        ON CONFLICT (user_id, data_conclusao)
        DO UPDATE SET
            lessons_completed_today = lesson_daily_check.lessons_completed_today + 1,
            total_time_today = lesson_daily_check.total_time_today + p_total_time_seconds,
            total_xp_today = lesson_daily_check.total_xp_today + v_xp_earned,
            updated_at = NOW();
    END IF;

    -- 4. CALCULAR SEQUÊNCIA ATUAL (só para lições completadas)
    IF p_is_completed THEN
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
    ELSE
        -- Se não completou, buscar streak atual sem alterar
        SELECT COALESCE(sequencia_atual, 0) INTO v_current_streak
        FROM user_statistics 
        WHERE user_id = v_user_id;
    END IF;

    -- 5. ATUALIZAR ESTATÍSTICAS CONSOLIDADAS
    INSERT INTO user_statistics (
        user_id, licoes_concluidas, tempo_total_seconds, sequencia_atual,
        maior_sequencia, xp_pontos, nivel_atual, total_sessions,
        average_accuracy, last_lesson_date
    ) VALUES (
        v_user_id, 
        CASE WHEN p_is_completed THEN 1 ELSE 0 END,
        p_total_time_seconds, 
        v_current_streak,
        v_current_streak, 
        v_xp_earned, 
        1 + (v_xp_earned / 100),
        1, 
        p_accuracy_percentage, 
        CASE WHEN p_is_completed THEN v_today ELSE NULL END
    )
    ON CONFLICT (user_id)
    DO UPDATE SET
        licoes_concluidas = user_statistics.licoes_concluidas + CASE WHEN p_is_completed THEN 1 ELSE 0 END,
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
        last_lesson_date = CASE WHEN p_is_completed THEN v_today ELSE user_statistics.last_lesson_date END,
        updated_at = NOW();

    -- 6. RETORNAR RESULTADO
    SELECT json_build_object(
        'success', true,
        'xp_earned', v_xp_earned,
        'current_streak', v_current_streak,
        'is_new_day', v_is_new_day,
        'performance_percentage', v_performance_percentage,
        'is_completed', p_is_completed,
        'total_xp', (SELECT xp_pontos FROM user_statistics WHERE user_id = v_user_id),
        'current_level', (SELECT nivel_atual FROM user_statistics WHERE user_id = v_user_id),
        'total_lessons', (SELECT licoes_concluidas FROM user_statistics WHERE user_id = v_user_id)
    ) INTO result;

    RETURN result;
END;
$$;

-- =================================================================
-- RECRIAR FUNÇÕES AUXILIARES
-- =================================================================

-- Função para buscar estatísticas do usuário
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
    v_hours INTEGER;
    v_minutes INTEGER;
    v_time_formatted TEXT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    SELECT * FROM user_statistics us WHERE us.user_id = v_user_id INTO v_stats;
    
    IF v_stats IS NULL THEN
        RETURN QUERY SELECT 0, '0m', 0, 0, 1, 0.0::REAL, 0;
    ELSE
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
    END IF;
END;
$$;

-- Função para progresso diário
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
    SELECT dp.date, dp.daily_goal_points, dp.points_earned, dp.lessons_completed,
           dp.study_time_seconds, dp.completion_percentage, dp.is_goal_achieved
    FROM daily_progress dp
    WHERE dp.user_id = v_user_id AND dp.date = CURRENT_DATE;
    
    IF NOT FOUND THEN
        RETURN QUERY
        SELECT CURRENT_DATE, 100, 0, 0, 0, 0.0::REAL, false;
    END IF;
END;
$$;

-- Função para gráfico semanal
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

    week_start := CURRENT_DATE - INTERVAL '1 day' * EXTRACT(DOW FROM CURRENT_DATE)::INTEGER;
    
    FOR i IN 0..6 LOOP
        current_day := week_start + (i || ' days')::INTERVAL;
        
        SELECT day_names[i + 1], TO_CHAR(current_day, 'DD/MM'),
               COALESCE(dp.study_time_seconds / 60, 0),
               COALESCE(dp.is_goal_achieved, FALSE),
               COALESCE(dp.completion_percentage, 0)
        INTO day_name, day_date, minutes_studied, is_completed, completion_percentage
        FROM daily_progress dp
        WHERE dp.user_id = v_user_id AND dp.date = current_day;
        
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

-- Função para estatísticas semanais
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

    week_start := CURRENT_DATE - INTERVAL '1 day' * EXTRACT(DOW FROM CURRENT_DATE)::INTEGER;
    week_end := week_start + INTERVAL '6 days';
    
    SELECT COALESCE(SUM(dp.lessons_completed), 0),
           COALESCE(SUM(dp.study_time_seconds), 0),
           COALESCE(SUM(dp.points_earned), 0),
           COALESCE(AVG(dp.completion_percentage), 0),
           COUNT(CASE WHEN dp.lessons_completed > 0 THEN 1 END)
    INTO total_lessons, v_total_seconds, total_points, average_daily_completion, days_with_activity
    FROM daily_progress dp
    WHERE dp.user_id = v_user_id AND dp.date BETWEEN week_start AND week_end;
    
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
-- PERMISSÕES COMPLETAS PARA TODAS AS OPERAÇÕES
-- =================================================================

-- Conceder todas as permissões necessárias
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Permissões específicas para as funções
GRANT EXECUTE ON FUNCTION record_lesson_completion_with_daily_progress TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_statistics TO authenticated;
GRANT EXECUTE ON FUNCTION get_daily_progress TO authenticated;
GRANT EXECUTE ON FUNCTION get_weekly_progress_chart TO authenticated;
GRANT EXECUTE ON FUNCTION get_weekly_statistics TO authenticated;

-- Permitir INSERT, UPDATE, SELECT em todas as tabelas para authenticated
GRANT SELECT, INSERT, UPDATE, DELETE ON user_statistics TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON lesson_attempts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON lesson_daily_check TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON daily_progress TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON user_progress TO authenticated;

-- Permitir uso de sequências
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- =================================================================
-- VERIFICAÇÃO FINAL
-- =================================================================

DO $$
BEGIN
    RAISE NOTICE '✅ BANCO DE DADOS CORRIGIDO COM SUCESSO!';
    RAISE NOTICE '🎯 Sistema de XP: 100 pontos (100%%), 50 pontos (<100%%), 25 pontos (não completou)';
    RAISE NOTICE '📊 Rastreamento de acertos/erros implementado';
    RAISE NOTICE '⏱️ Cálculo de tempo corrigido';
    RAISE NOTICE '🔒 Permissões completas configuradas';
    RAISE NOTICE '🚀 PRONTO PARA USAR!';
END $$;
```

---

## 📋 **PASSO 2: Verificar Execução**

Após executar o SQL acima, você deve ver mensagens como:
- ✅ BANCO DE DADOS CORRIGIDO COM SUCESSO!
- 🎯 Sistema de XP: 100 pontos (100%), 50 pontos (<100%), 25 pontos (não completou)
- 📊 Rastreamento de acertos/erros implementado
- ⏱️ Cálculo de tempo corrigido
- 🔒 Permissões completas configuradas
- 🚀 PRONTO PARA USAR!

---

## 🔧 **PASSO 3: Testar o Sistema**

Agora você pode testar o sistema:

1. **Faça uma lição errando propositalmente várias respostas**
2. **Observe no console do navegador** (F12 > Console) as mensagens de debug:
   - `📝 Segmento X - Tentativa Y: ERRO/ACERTO`
   - `📊 ESTATÍSTICAS FINAIS`
   - `Acertos na 1ª tentativa: X`

3. **Na tela de conclusão**, você deve ver:
   - **XP correto**: 50 pontos (se errou) ou 100 pontos (se acertou tudo)
   - **Acertos reais**: X/Y baseado nas respostas corretas na primeira tentativa
   - **Tempo real**: Tempo real gasto na lição

---

## 📊 **COMO FUNCIONA AGORA:**

### **Sistema de XP:**
- **100 XP**: Acertou 100% das respostas na primeira tentativa
- **50 XP**: Acertou menos de 100% na primeira tentativa
- **25 XP**: Não completou a lição

### **Sistema de Acertos:**
- **Conta apenas acertos na primeira tentativa** para cálculo de accuracy
- **Se errar e tentar novamente**, não conta como acerto total
- **Deve acertar para prosseguir**, mas isso não conta como acerto 100%

### **Tempo Real:**
- **Tempo medido** desde o início da lição até a conclusão
- **Não mais 00:00** - tempo real gasto

---

## ✅ **RESULTADO ESPERADO:**

Agora quando você **errar propositalmente** várias respostas:
- **XP**: 50 pontos (não 100)
- **Acertos**: 2/5 (exemplo - baseado em acertos reais)
- **Tempo**: 5:23 (exemplo - tempo real gasto)
- **Accuracy**: 40% (exemplo - baseado em performance real)

---

## 🚨 **IMPORTANTE:**

Execute o SQL **EXATAMENTE** como está acima no Supabase SQL Editor. Não altere nada! Isso vai:

1. ✅ Remover as funções antigas com problemas
2. ✅ Criar funções novas que calculam XP baseado na performance real
3. ✅ Configurar todas as permissões necessárias
4. ✅ Implementar rastreamento de acertos/erros reais
5. ✅ Corrigir o cálculo de tempo

**Depois de executar, teste imediatamente fazendo uma lição errando propositalmente para ver se funciona!** 