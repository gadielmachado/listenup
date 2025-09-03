-- Script para criar a tabela de progresso da lição atual
-- Execute este script no seu banco de dados Supabase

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