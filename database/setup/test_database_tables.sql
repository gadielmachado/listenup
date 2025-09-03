-- Script para testar se as tabelas foram criadas corretamente
-- Execute este script no SQL Editor do Supabase

-- 1. Verificar se as tabelas existem
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_name IN ('user_progress', 'current_lesson_progress')
ORDER BY table_name;

-- 2. Verificar a estrutura da tabela user_progress
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_progress'
ORDER BY ordinal_position;

-- 3. Verificar a estrutura da tabela current_lesson_progress
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'current_lesson_progress'
ORDER BY ordinal_position;

-- 4. Verificar se as políticas RLS existem
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename IN ('user_progress', 'current_lesson_progress')
ORDER BY tablename, policyname;

-- 5. Verificar se os índices existem
SELECT 
    indexname,
    tablename,
    indexdef
FROM pg_indexes 
WHERE tablename IN ('user_progress', 'current_lesson_progress')
ORDER BY tablename, indexname;

-- 6. Testar inserção de dados (apenas para verificar se funciona)
-- Descomente as linhas abaixo para testar (substitua USER_ID pelo ID real do usuário)
/*
INSERT INTO current_lesson_progress (
    user_id,
    lesson_id,
    track_id,
    lesson_title,
    track_progress,
    total_tracks,
    time_spent_seconds
) VALUES (
    'USER_ID_AQUI',  -- Substitua pelo ID real do usuário
    1,
    1,
    'Teste de Lição',
    0,
    5,
    0
) ON CONFLICT (user_id) DO UPDATE SET
    lesson_id = EXCLUDED.lesson_id,
    track_id = EXCLUDED.track_id,
    lesson_title = EXCLUDED.lesson_title,
    track_progress = EXCLUDED.track_progress,
    total_tracks = EXCLUDED.total_tracks,
    time_spent_seconds = EXCLUDED.time_spent_seconds,
    last_updated = NOW();

-- Verificar se foi inserido
SELECT * FROM current_lesson_progress WHERE user_id = 'USER_ID_AQUI';
*/ 