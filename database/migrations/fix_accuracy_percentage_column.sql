-- Script para corrigir o problema da coluna accuracy_percentage
-- Execute este script no seu banco de dados Supabase

-- 1. Verificar se a coluna accuracy_percentage existe
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_progress' 
        AND column_name = 'accuracy_percentage'
    ) THEN
        -- Adicionar a coluna se ela não existir
        ALTER TABLE user_progress ADD COLUMN accuracy_percentage REAL DEFAULT 0.0;
        RAISE NOTICE 'Coluna accuracy_percentage adicionada à tabela user_progress';
    ELSE
        RAISE NOTICE 'Coluna accuracy_percentage já existe na tabela user_progress';
    END IF;
END $$;

-- 2. Verificar se a tabela current_lesson_progress existe
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'current_lesson_progress'
    ) THEN
        -- Criar a tabela se ela não existir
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
        
        -- Criar índices
        CREATE INDEX idx_current_lesson_progress_user_id ON current_lesson_progress(user_id);
        CREATE INDEX idx_current_lesson_progress_last_updated ON current_lesson_progress(last_updated);
        
        -- Habilitar RLS
        ALTER TABLE current_lesson_progress ENABLE ROW LEVEL SECURITY;
        
        -- Criar políticas
        CREATE POLICY "Users can view their own lesson progress" ON current_lesson_progress
            FOR SELECT USING (auth.uid() = user_id);
        
        CREATE POLICY "Users can insert their own lesson progress" ON current_lesson_progress
            FOR INSERT WITH CHECK (auth.uid() = user_id);
        
        CREATE POLICY "Users can update their own lesson progress" ON current_lesson_progress
            FOR UPDATE USING (auth.uid() = user_id);
        
        CREATE POLICY "Users can delete their own lesson progress" ON current_lesson_progress
            FOR DELETE USING (auth.uid() = user_id);
        
        -- Criar trigger para atualizar last_updated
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
            
        RAISE NOTICE 'Tabela current_lesson_progress criada';
    ELSE
        RAISE NOTICE 'Tabela current_lesson_progress já existe';
    END IF;
END $$;

-- 3. Verificar e corrigir a estrutura da tabela user_progress
DO $$
BEGIN
    -- Verificar se todas as colunas necessárias existem
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_progress' 
        AND column_name = 'track_id'
    ) THEN
        ALTER TABLE user_progress ADD COLUMN track_id INTEGER;
        RAISE NOTICE 'Coluna track_id adicionada à tabela user_progress';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_progress' 
        AND column_name = 'attempts'
    ) THEN
        ALTER TABLE user_progress ADD COLUMN attempts INTEGER DEFAULT 0;
        RAISE NOTICE 'Coluna attempts adicionada à tabela user_progress';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_progress' 
        AND column_name = 'last_attempt_at'
    ) THEN
        ALTER TABLE user_progress ADD COLUMN last_attempt_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Coluna last_attempt_at adicionada à tabela user_progress';
    END IF;
END $$;

-- 4. Recarregar o cache do schema (isso pode ajudar com problemas de cache)
NOTIFY pgrst, 'reload schema';

-- 5. Verificar a estrutura final das tabelas
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name IN ('user_progress', 'current_lesson_progress')
ORDER BY table_name, ordinal_position; 