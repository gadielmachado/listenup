-- Script para forçar a criação das tabelas
-- Execute este script no SQL Editor do Supabase

-- 1. Remover tabelas existentes (se houver)
DROP TABLE IF EXISTS current_lesson_progress CASCADE;
DROP TABLE IF EXISTS user_progress CASCADE;

-- 2. Criar tabela user_progress
CREATE TABLE user_progress (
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

-- 3. Criar tabela current_lesson_progress
CREATE TABLE current_lesson_progress (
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

-- 4. Criar índices
CREATE INDEX idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX idx_user_progress_lesson_id ON user_progress(lesson_id);
CREATE INDEX idx_current_lesson_progress_user_id ON current_lesson_progress(user_id);
CREATE INDEX idx_current_lesson_progress_last_updated ON current_lesson_progress(last_updated);

-- 5. Habilitar RLS
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE current_lesson_progress ENABLE ROW LEVEL SECURITY;

-- 6. Criar políticas
CREATE POLICY "Users can manage own progress" ON user_progress
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own lesson progress" ON current_lesson_progress
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own lesson progress" ON current_lesson_progress
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own lesson progress" ON current_lesson_progress
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own lesson progress" ON current_lesson_progress
    FOR DELETE USING (auth.uid() = user_id);

-- 7. Criar trigger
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

-- 8. Recarregar cache
NOTIFY pgrst, 'reload schema';

-- 9. Verificar se foi criado
SELECT 'Tabelas criadas com sucesso!' as status;

SELECT 
    table_name,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name IN ('user_progress', 'current_lesson_progress')
ORDER BY table_name, ordinal_position; 