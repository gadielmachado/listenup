-- Configuração completa do banco de dados para ListenUp
-- Execute este script no Supabase SQL Editor

-- 1. Criar tabela de progresso diário se não existir
CREATE TABLE IF NOT EXISTS daily_progress (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    daily_goal_points INTEGER DEFAULT 100,
    points_earned INTEGER DEFAULT 0,
    lessons_completed INTEGER DEFAULT 0,
    study_time_seconds INTEGER DEFAULT 0,
    completion_percentage DECIMAL DEFAULT 0,
    is_goal_achieved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- 2. Criar tabela de estatísticas semanais se não existir
CREATE TABLE IF NOT EXISTS weekly_statistics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    week_start_date DATE NOT NULL,
    week_end_date DATE NOT NULL,
    total_lessons INTEGER DEFAULT 0,
    total_study_time_seconds INTEGER DEFAULT 0,
    total_points INTEGER DEFAULT 0,
    days_with_activity INTEGER DEFAULT 0,
    average_daily_completion DECIMAL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, week_start_date)
);

-- 3. Função para buscar progresso diário
CREATE OR REPLACE FUNCTION get_daily_progress()
RETURNS TABLE (
    date DATE,
    daily_goal_points INTEGER,
    points_earned INTEGER,
    lessons_completed INTEGER,
    study_time_seconds INTEGER,
    completion_percentage DECIMAL,
    is_goal_achieved BOOLEAN
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
        dp.is_goal_achieved
    FROM daily_progress dp
    WHERE dp.user_id = auth.uid()
    AND dp.date = CURRENT_DATE
    LIMIT 1;
END;
$$;

-- 4. Função para buscar estatísticas semanais
CREATE OR REPLACE FUNCTION get_weekly_statistics()
RETURNS TABLE (
    total_lessons INTEGER,
    total_time_formatted TEXT,
    total_points INTEGER,
    average_daily_completion DECIMAL,
    days_with_activity INTEGER
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    week_start DATE;
    week_end DATE;
    total_time_seconds INTEGER;
    hours INTEGER;
    minutes INTEGER;
BEGIN
    -- Calcular início e fim da semana (Segunda a Domingo)
    week_start := CURRENT_DATE - INTERVAL '1 day' * EXTRACT(DOW FROM CURRENT_DATE)::INTEGER;
    week_end := week_start + INTERVAL '6 days';
    
    -- Buscar ou criar estatísticas da semana
    SELECT 
        COALESCE(ws.total_lessons, 0),
        COALESCE(ws.total_study_time_seconds, 0),
        COALESCE(ws.total_points, 0),
        COALESCE(ws.days_with_activity, 0),
        COALESCE(ws.average_daily_completion, 0)
    INTO 
        total_lessons,
        total_time_seconds,
        total_points,
        days_with_activity,
        average_daily_completion
    FROM weekly_statistics ws
    WHERE ws.user_id = auth.uid()
    AND ws.week_start_date = week_start;
    
    -- Se não encontrou dados, calcular a partir do progresso diário
    IF total_lessons IS NULL THEN
        SELECT 
            COALESCE(SUM(dp.lessons_completed), 0),
            COALESCE(SUM(dp.study_time_seconds), 0),
            COALESCE(SUM(dp.points_earned), 0),
            COUNT(DISTINCT dp.date) FILTER (WHERE dp.lessons_completed > 0),
            COALESCE(AVG(dp.completion_percentage), 0)
        INTO 
            total_lessons,
            total_time_seconds,
            total_points,
            days_with_activity,
            average_daily_completion
        FROM daily_progress dp
        WHERE dp.user_id = auth.uid()
        AND dp.date BETWEEN week_start AND week_end;
    END IF;
    
    -- Formatar tempo
    hours := total_time_seconds / 3600;
    minutes := (total_time_seconds % 3600) / 60;
    
    IF hours > 0 THEN
        total_time_formatted := hours || 'h ' || minutes || 'm';
    ELSE
        total_time_formatted := minutes || 'm';
    END IF;
    
    RETURN QUERY
    SELECT 
        COALESCE(total_lessons, 0),
        COALESCE(total_time_formatted, '0m'),
        COALESCE(total_points, 0),
        COALESCE(average_daily_completion, 0.0),
        COALESCE(days_with_activity, 0);
END;
$$;

-- 5. Função para buscar dados do gráfico semanal
CREATE OR REPLACE FUNCTION get_weekly_progress_chart()
RETURNS TABLE (
    day_name TEXT,
    day_date TEXT,
    minutes_studied INTEGER,
    is_completed BOOLEAN,
    completion_percentage DECIMAL
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    week_start DATE;
    current_day DATE;
    day_names TEXT[] := ARRAY['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
BEGIN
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
        WHERE dp.user_id = auth.uid()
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

-- 6. Função para registrar conclusão de lição com progresso diário
CREATE OR REPLACE FUNCTION record_lesson_completion_with_daily_progress(
    p_user_id UUID,
    p_lesson_id INTEGER,
    p_total_time_seconds INTEGER,
    p_accuracy_percentage DECIMAL,
    p_correct_answers INTEGER,
    p_total_questions INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    points_earned INTEGER := 800; -- Cada lição vale 800 pontos
    today_date DATE := CURRENT_DATE;
    current_daily_progress daily_progress%ROWTYPE;
    new_completion_percentage DECIMAL;
BEGIN
    -- 1. Inserir estatística da lição
    INSERT INTO lesson_statistics (
        user_id,
        lesson_id,
        total_time_seconds,
        accuracy_percentage,
        correct_answers,
        total_questions,
        points_earned,
        completed_at
    ) VALUES (
        p_user_id,
        p_lesson_id,
        p_total_time_seconds,
        p_accuracy_percentage,
        p_correct_answers,
        p_total_questions,
        points_earned,
        NOW()
    );
    
    -- 2. Atualizar XP do usuário
    INSERT INTO user_xp (
        user_id,
        total_xp,
        current_level,
        xp_for_next_level,
        lessons_completed,
        total_study_time_seconds
    ) VALUES (
        p_user_id,
        points_earned,
        1,
        100 - points_earned,
        1,
        p_total_time_seconds
    )
    ON CONFLICT (user_id) 
    DO UPDATE SET
        total_xp = user_xp.total_xp + points_earned,
        current_level = FLOOR((user_xp.total_xp + points_earned) / 100) + 1,
        xp_for_next_level = (FLOOR((user_xp.total_xp + points_earned) / 100) + 1) * 100 - (user_xp.total_xp + points_earned),
        lessons_completed = user_xp.lessons_completed + 1,
        total_study_time_seconds = user_xp.total_study_time_seconds + p_total_time_seconds,
        updated_at = NOW();
    
    -- 3. Buscar progresso diário atual
    SELECT * INTO current_daily_progress
    FROM daily_progress
    WHERE user_id = p_user_id AND date = today_date;
    
    -- 4. Calcular nova porcentagem de conclusão
    new_completion_percentage := LEAST(((COALESCE(current_daily_progress.points_earned, 0) + points_earned) * 100.0 / 100), 100);
    
    -- 5. Atualizar ou inserir progresso diário
    INSERT INTO daily_progress (
        user_id,
        date,
        daily_goal_points,
        points_earned,
        lessons_completed,
        study_time_seconds,
        completion_percentage,
        is_goal_achieved
    ) VALUES (
        p_user_id,
        today_date,
        100, -- Meta diária padrão de 100 pontos
        points_earned,
        1,
        p_total_time_seconds,
        new_completion_percentage,
        new_completion_percentage >= 100
    )
    ON CONFLICT (user_id, date)
    DO UPDATE SET
        points_earned = daily_progress.points_earned + points_earned,
        lessons_completed = daily_progress.lessons_completed + 1,
        study_time_seconds = daily_progress.study_time_seconds + p_total_time_seconds,
        completion_percentage = LEAST(((daily_progress.points_earned + points_earned) * 100.0 / daily_progress.daily_goal_points), 100),
        is_goal_achieved = ((daily_progress.points_earned + points_earned) >= daily_progress.daily_goal_points),
        updated_at = NOW();
END;
$$;

-- 7. Configurar RLS (Row Level Security)
ALTER TABLE daily_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_statistics ENABLE ROW LEVEL SECURITY;

-- 8. Criar políticas RLS para daily_progress
DROP POLICY IF EXISTS "Users can view their own daily progress" ON daily_progress;
CREATE POLICY "Users can view their own daily progress" ON daily_progress
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own daily progress" ON daily_progress;
CREATE POLICY "Users can insert their own daily progress" ON daily_progress
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own daily progress" ON daily_progress;
CREATE POLICY "Users can update their own daily progress" ON daily_progress
    FOR UPDATE USING (auth.uid() = user_id);

-- 9. Criar políticas RLS para weekly_statistics
DROP POLICY IF EXISTS "Users can view their own weekly statistics" ON weekly_statistics;
CREATE POLICY "Users can view their own weekly statistics" ON weekly_statistics
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own weekly statistics" ON weekly_statistics;
CREATE POLICY "Users can insert their own weekly statistics" ON weekly_statistics
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own weekly statistics" ON weekly_statistics;
CREATE POLICY "Users can update their own weekly statistics" ON weekly_statistics
    FOR UPDATE USING (auth.uid() = user_id);

-- 10. Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_daily_progress_user_date ON daily_progress(user_id, date);
CREATE INDEX IF NOT EXISTS idx_weekly_statistics_user_week ON weekly_statistics(user_id, week_start_date);
CREATE INDEX IF NOT EXISTS idx_lesson_statistics_user_id ON lesson_statistics(user_id);
CREATE INDEX IF NOT EXISTS idx_user_xp_user_id ON user_xp(user_id);
CREATE INDEX IF NOT EXISTS idx_study_streak_user_id ON study_streak(user_id);

-- Tabela para armazenar o progresso da lição atual do usuário
CREATE TABLE IF NOT EXISTS current_lesson_progress (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL,
    track_id INTEGER NOT NULL,
    lesson_title TEXT NOT NULL,
    track_progress INTEGER NOT NULL DEFAULT 0,
    total_tracks INTEGER NOT NULL,
    time_spent_seconds INTEGER NOT NULL DEFAULT 0,
    lesson_started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_current_lesson_progress_user_id ON current_lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_current_lesson_progress_last_updated ON current_lesson_progress(last_updated);

-- RLS (Row Level Security)
ALTER TABLE current_lesson_progress ENABLE ROW LEVEL SECURITY;

-- Policies para segurança
CREATE POLICY "Users can view their own lesson progress" ON current_lesson_progress
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own lesson progress" ON current_lesson_progress
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own lesson progress" ON current_lesson_progress
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own lesson progress" ON current_lesson_progress
    FOR DELETE USING (auth.uid() = user_id);

-- Trigger para atualizar automaticamente o campo last_updated
CREATE OR REPLACE FUNCTION update_current_lesson_progress_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_current_lesson_progress_updated_at
    BEFORE UPDATE ON current_lesson_progress
    FOR EACH ROW
    EXECUTE FUNCTION update_current_lesson_progress_updated_at();

-- Tabela para armazenar metadados específicos de cada lição
CREATE TABLE IF NOT EXISTS lesson_metadata (
    id SERIAL PRIMARY KEY,
    lesson_id INTEGER NOT NULL UNIQUE,
    lesson_title TEXT NOT NULL,
    total_words INTEGER NOT NULL DEFAULT 0,
    total_tracks INTEGER NOT NULL DEFAULT 0,
    difficulty_level TEXT DEFAULT 'medium',
    estimated_duration_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_lesson_metadata_lesson_id ON lesson_metadata(lesson_id);

-- RLS (Row Level Security) - dados públicos para leitura
ALTER TABLE lesson_metadata ENABLE ROW LEVEL SECURITY;

-- Policy para permitir leitura para todos os usuários autenticados
CREATE POLICY "Authenticated users can view lesson metadata" ON lesson_metadata
    FOR SELECT USING (auth.role() = 'authenticated');

-- Trigger para atualizar automaticamente o campo updated_at
CREATE OR REPLACE FUNCTION update_lesson_metadata_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_lesson_metadata_updated_at
    BEFORE UPDATE ON lesson_metadata
    FOR EACH ROW
    EXECUTE FUNCTION update_lesson_metadata_updated_at();

-- Inserir dados das lições existentes
INSERT INTO lesson_metadata (lesson_id, lesson_title, total_words, total_tracks, difficulty_level, estimated_duration_minutes) VALUES
(1, 'Ross and His Dad Talk About Fatherhood | Friends', 45, 7, 'medium', 15),
(2, 'OUR PRICES HAVE NEVER BEEN LOWER! - The Office US', 38, 11, 'medium', 8),
(3, 'Keanu Reeves Spills Exciting Details on John Wick: Chapter 4', 42, 8, 'medium', 10),
(4, 'STORYTIME FROM ANONYMOUS', 35, 6, 'hard', 8),
(5, 'How I Met Your Mother | Season 1 | Marriage Agency', 40, 9, 'hard', 12),
(6, 'Joe Rogan Experience #2308 - Jordan Peterson', 55, 10, 'hard', 18),
(7, 'Inside The Spiritual Mind of Will Smith', 33, 7, 'hard', 10),
(8, 'Sheldon Loses His Confidential Notebook | The Big Bang Theory', 41, 8, 'medium', 12),
(9, '1955 vs 2025, who actually had it better?', 48, 9, 'hard', 15),
(10, 'I''m Broke, What Business Do I Start?', 39, 8, 'hard', 12)
ON CONFLICT (lesson_id) DO UPDATE SET
    lesson_title = EXCLUDED.lesson_title,
    total_words = EXCLUDED.total_words,
    total_tracks = EXCLUDED.total_tracks,
    difficulty_level = EXCLUDED.difficulty_level,
    estimated_duration_minutes = EXCLUDED.estimated_duration_minutes,
    updated_at = NOW(); 