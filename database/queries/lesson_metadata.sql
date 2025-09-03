-- Script para criar tabela de metadados das lições
-- Execute este script no seu banco de dados Supabase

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

-- Policy para permitir inserção/atualização apenas para administradores
CREATE POLICY "Admins can manage lesson metadata" ON lesson_metadata
    FOR ALL USING (auth.uid() IN (
        SELECT user_id FROM admin_users -- Assumindo que você tenha uma tabela de admins
    ));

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