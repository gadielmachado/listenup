-- Script para corrigir problemas de schema no banco de dados
-- Execute este script no seu banco de dados Supabase

-- 1. Verificar e corrigir a tabela user_progress
DO $$
BEGIN
    -- Verificar se a tabela user_progress existe
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_progress') THEN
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
        RAISE NOTICE 'Tabela user_progress criada';
    ELSE
        RAISE NOTICE 'Tabela user_progress já existe';
    END IF;
    
    -- Verificar e adicionar colunas que podem estar faltando
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_progress' AND column_name = 'accuracy_percentage') THEN
        ALTER TABLE user_progress ADD COLUMN accuracy_percentage REAL DEFAULT 0.0;
        RAISE NOTICE 'Coluna accuracy_percentage adicionada à tabela user_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_progress' AND column_name = 'track_id') THEN
        ALTER TABLE user_progress ADD COLUMN track_id INTEGER;
        RAISE NOTICE 'Coluna track_id adicionada à tabela user_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_progress' AND column_name = 'attempts') THEN
        ALTER TABLE user_progress ADD COLUMN attempts INTEGER DEFAULT 0;
        RAISE NOTICE 'Coluna attempts adicionada à tabela user_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_progress' AND column_name = 'last_attempt_at') THEN
        ALTER TABLE user_progress ADD COLUMN last_attempt_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Coluna last_attempt_at adicionada à tabela user_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_progress' AND column_name = 'updated_at') THEN
        ALTER TABLE user_progress ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Coluna updated_at adicionada à tabela user_progress';
    END IF;
END $$;

-- 2. Verificar e corrigir a tabela current_lesson_progress
DO $$
BEGIN
    -- Verificar se a tabela current_lesson_progress existe
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'current_lesson_progress') THEN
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
        RAISE NOTICE 'Tabela current_lesson_progress criada';
    ELSE
        RAISE NOTICE 'Tabela current_lesson_progress já existe';
    END IF;
    
    -- Verificar e adicionar colunas que podem estar faltando
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'current_lesson_progress' AND column_name = 'track_id') THEN
        ALTER TABLE current_lesson_progress ADD COLUMN track_id INTEGER NOT NULL DEFAULT 0;
        RAISE NOTICE 'Coluna track_id adicionada à tabela current_lesson_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'current_lesson_progress' AND column_name = 'lesson_title') THEN
        ALTER TABLE current_lesson_progress ADD COLUMN lesson_title TEXT NOT NULL DEFAULT '';
        RAISE NOTICE 'Coluna lesson_title adicionada à tabela current_lesson_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'current_lesson_progress' AND column_name = 'track_progress') THEN
        ALTER TABLE current_lesson_progress ADD COLUMN track_progress INTEGER NOT NULL DEFAULT 0;
        RAISE NOTICE 'Coluna track_progress adicionada à tabela current_lesson_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'current_lesson_progress' AND column_name = 'total_tracks') THEN
        ALTER TABLE current_lesson_progress ADD COLUMN total_tracks INTEGER NOT NULL DEFAULT 0;
        RAISE NOTICE 'Coluna total_tracks adicionada à tabela current_lesson_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'current_lesson_progress' AND column_name = 'time_spent_seconds') THEN
        ALTER TABLE current_lesson_progress ADD COLUMN time_spent_seconds INTEGER NOT NULL DEFAULT 0;
        RAISE NOTICE 'Coluna time_spent_seconds adicionada à tabela current_lesson_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'current_lesson_progress' AND column_name = 'lesson_started_at') THEN
        ALTER TABLE current_lesson_progress ADD COLUMN lesson_started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Coluna lesson_started_at adicionada à tabela current_lesson_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'current_lesson_progress' AND column_name = 'last_updated') THEN
        ALTER TABLE current_lesson_progress ADD COLUMN last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Coluna last_updated adicionada à tabela current_lesson_progress';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'current_lesson_progress' AND column_name = 'created_at') THEN
        ALTER TABLE current_lesson_progress ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Coluna created_at adicionada à tabela current_lesson_progress';
    END IF;
END $$;

-- 3. Criar índices se não existirem
DO $$
BEGIN
    -- Índices para user_progress
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_user_progress_user_id') THEN
        CREATE INDEX idx_user_progress_user_id ON user_progress(user_id);
        RAISE NOTICE 'Índice idx_user_progress_user_id criado';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_user_progress_lesson_id') THEN
        CREATE INDEX idx_user_progress_lesson_id ON user_progress(lesson_id);
        RAISE NOTICE 'Índice idx_user_progress_lesson_id criado';
    END IF;
    
    -- Índices para current_lesson_progress
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_current_lesson_progress_user_id') THEN
        CREATE INDEX idx_current_lesson_progress_user_id ON current_lesson_progress(user_id);
        RAISE NOTICE 'Índice idx_current_lesson_progress_user_id criado';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_current_lesson_progress_last_updated') THEN
        CREATE INDEX idx_current_lesson_progress_last_updated ON current_lesson_progress(last_updated);
        RAISE NOTICE 'Índice idx_current_lesson_progress_last_updated criado';
    END IF;
END $$;

-- 4. Habilitar RLS e criar políticas
DO $$
BEGIN
    -- RLS para user_progress
    ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_progress' AND policyname = 'Users can manage own progress') THEN
        CREATE POLICY "Users can manage own progress" ON user_progress
            FOR ALL USING (auth.uid() = user_id);
        RAISE NOTICE 'Política para user_progress criada';
    END IF;
    
    -- RLS para current_lesson_progress
    ALTER TABLE current_lesson_progress ENABLE ROW LEVEL SECURITY;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'current_lesson_progress' AND policyname = 'Users can view their own lesson progress') THEN
        CREATE POLICY "Users can view their own lesson progress" ON current_lesson_progress
            FOR SELECT USING (auth.uid() = user_id);
        RAISE NOTICE 'Política de SELECT para current_lesson_progress criada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'current_lesson_progress' AND policyname = 'Users can insert their own lesson progress') THEN
        CREATE POLICY "Users can insert their own lesson progress" ON current_lesson_progress
            FOR INSERT WITH CHECK (auth.uid() = user_id);
        RAISE NOTICE 'Política de INSERT para current_lesson_progress criada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'current_lesson_progress' AND policyname = 'Users can update their own lesson progress') THEN
        CREATE POLICY "Users can update their own lesson progress" ON current_lesson_progress
            FOR UPDATE USING (auth.uid() = user_id);
        RAISE NOTICE 'Política de UPDATE para current_lesson_progress criada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'current_lesson_progress' AND policyname = 'Users can delete their own lesson progress') THEN
        CREATE POLICY "Users can delete their own lesson progress" ON current_lesson_progress
            FOR DELETE USING (auth.uid() = user_id);
        RAISE NOTICE 'Política de DELETE para current_lesson_progress criada';
    END IF;
END $$;

-- 5. Criar trigger para atualizar last_updated
DO $$
BEGIN
    -- Função para atualizar last_updated
    CREATE OR REPLACE FUNCTION update_current_lesson_progress_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.last_updated = NOW();
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
    
    -- Trigger para current_lesson_progress
    DROP TRIGGER IF EXISTS update_current_lesson_progress_updated_at ON current_lesson_progress;
    CREATE TRIGGER update_current_lesson_progress_updated_at
        BEFORE UPDATE ON current_lesson_progress
        FOR EACH ROW
        EXECUTE FUNCTION update_current_lesson_progress_updated_at();
    
    RAISE NOTICE 'Trigger para current_lesson_progress criado';
END $$;

-- 6. Recarregar o cache do schema
NOTIFY pgrst, 'reload schema';

-- 7. Verificar a estrutura final das tabelas
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name IN ('user_progress', 'current_lesson_progress')
ORDER BY table_name, ordinal_position; 