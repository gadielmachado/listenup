-- Script simplificado para corrigir problemas de schema no banco de dados
-- Execute este script no seu banco de dados Supabase

-- 1. Verificar e corrigir a tabela user_progress
-- Verificar se a tabela user_progress existe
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

-- Adicionar colunas que podem estar faltando
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS accuracy_percentage REAL DEFAULT 0.0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS track_id INTEGER;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS attempts INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS last_attempt_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 2. Verificar e corrigir a tabela current_lesson_progress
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

-- Adicionar colunas que podem estar faltando
ALTER TABLE current_lesson_progress ADD COLUMN IF NOT EXISTS track_id INTEGER NOT NULL DEFAULT 0;
ALTER TABLE current_lesson_progress ADD COLUMN IF NOT EXISTS lesson_title TEXT NOT NULL DEFAULT '';
ALTER TABLE current_lesson_progress ADD COLUMN IF NOT EXISTS track_progress INTEGER NOT NULL DEFAULT 0;
ALTER TABLE current_lesson_progress ADD COLUMN IF NOT EXISTS total_tracks INTEGER NOT NULL DEFAULT 0;
ALTER TABLE current_lesson_progress ADD COLUMN IF NOT EXISTS time_spent_seconds INTEGER NOT NULL DEFAULT 0;
ALTER TABLE current_lesson_progress ADD COLUMN IF NOT EXISTS lesson_started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE current_lesson_progress ADD COLUMN IF NOT EXISTS last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE current_lesson_progress ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 3. Criar índices
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_lesson_id ON user_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_current_lesson_progress_user_id ON current_lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_current_lesson_progress_last_updated ON current_lesson_progress(last_updated);

-- 4. Habilitar RLS
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE current_lesson_progress ENABLE ROW LEVEL SECURITY;

-- 5. Criar políticas (remover políticas existentes primeiro)
DROP POLICY IF EXISTS "Users can manage own progress" ON user_progress;
CREATE POLICY "Users can manage own progress" ON user_progress
    FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own lesson progress" ON current_lesson_progress;
CREATE POLICY "Users can view their own lesson progress" ON current_lesson_progress
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own lesson progress" ON current_lesson_progress;
CREATE POLICY "Users can insert their own lesson progress" ON current_lesson_progress
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own lesson progress" ON current_lesson_progress;
CREATE POLICY "Users can update their own lesson progress" ON current_lesson_progress
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own lesson progress" ON current_lesson_progress;
CREATE POLICY "Users can delete their own lesson progress" ON current_lesson_progress
    FOR DELETE USING (auth.uid() = user_id);

-- 6. Criar trigger para atualizar last_updated
CREATE OR REPLACE FUNCTION update_current_lesson_progress_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_current_lesson_progress_updated_at ON current_lesson_progress;
CREATE TRIGGER update_current_lesson_progress_updated_at
    BEFORE UPDATE ON current_lesson_progress
    FOR EACH ROW
    EXECUTE FUNCTION update_current_lesson_progress_updated_at();

-- 7. Recarregar o cache do schema
NOTIFY pgrst, 'reload schema';

-- 8. Verificar a estrutura final das tabelas
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name IN ('user_progress', 'current_lesson_progress')
ORDER BY table_name, ordinal_position; 