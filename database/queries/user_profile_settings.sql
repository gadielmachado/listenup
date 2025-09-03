-- =================================================================
-- CONFIGURAÇÕES DE PERFIL DO USUÁRIO - LISTENUP
-- Execute este script no Supabase SQL Editor
-- =================================================================

-- Criar tabela para configurações do perfil do usuário
CREATE TABLE IF NOT EXISTS user_profile_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT DEFAULT NULL,
    user_level_title TEXT DEFAULT 'Estudante Iniciante',
    preferred_language TEXT DEFAULT 'pt-BR',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_user_profile_settings_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER update_user_profile_settings_updated_at
    BEFORE UPDATE ON user_profile_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_user_profile_settings_updated_at();

-- Função para inicializar configurações do usuário quando necessário
CREATE OR REPLACE FUNCTION init_user_profile_settings(p_user_id UUID)
RETURNS TABLE(
    display_name TEXT,
    user_level_title TEXT,
    preferred_language TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_settings RECORD;
BEGIN
    -- Verificar se já existe configuração para o usuário
    SELECT ups.display_name, ups.user_level_title, ups.preferred_language
    INTO v_settings
    FROM user_profile_settings ups
    WHERE ups.user_id = p_user_id;

    -- Se não existe, criar com valores padrão
    IF NOT FOUND THEN
        INSERT INTO user_profile_settings (user_id, display_name, user_level_title, preferred_language)
        VALUES (p_user_id, NULL, 'Estudante Iniciante', 'pt-BR')
        RETURNING user_profile_settings.display_name, user_profile_settings.user_level_title, user_profile_settings.preferred_language
        INTO v_settings;
    END IF;

    -- Retornar os dados
    RETURN QUERY SELECT v_settings.display_name, v_settings.user_level_title, v_settings.preferred_language;
END;
$$;

-- Função para atualizar configurações do usuário
CREATE OR REPLACE FUNCTION update_user_profile_settings(
    p_display_name TEXT DEFAULT NULL,
    p_user_level_title TEXT DEFAULT NULL,
    p_preferred_language TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_result JSON;
BEGIN
    -- Verificar se usuário está autenticado
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    -- Inicializar configurações se não existem
    PERFORM init_user_profile_settings(v_user_id);

    -- Atualizar apenas os campos fornecidos
    UPDATE user_profile_settings
    SET 
        display_name = COALESCE(p_display_name, display_name),
        user_level_title = COALESCE(p_user_level_title, user_level_title),
        preferred_language = COALESCE(p_preferred_language, preferred_language),
        updated_at = NOW()
    WHERE user_id = v_user_id;

    -- Retornar dados atualizados
    SELECT json_build_object(
        'display_name', ups.display_name,
        'user_level_title', ups.user_level_title,
        'preferred_language', ups.preferred_language,
        'updated_at', ups.updated_at
    )
    INTO v_result
    FROM user_profile_settings ups
    WHERE ups.user_id = v_user_id;

    RETURN v_result;
END;
$$;

-- Função para buscar configurações do usuário
CREATE OR REPLACE FUNCTION get_user_profile_settings()
RETURNS TABLE(
    display_name TEXT,
    user_level_title TEXT,
    preferred_language TEXT,
    email TEXT,
    member_since TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_email TEXT;
    v_created_at TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Verificar se usuário está autenticado
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    -- Buscar email e data de criação do usuário
    SELECT au.email, au.created_at INTO v_email, v_created_at
    FROM auth.users au
    WHERE au.id = v_user_id;

    -- Inicializar configurações se não existem
    PERFORM init_user_profile_settings(v_user_id);

    -- Retornar dados
    RETURN QUERY
    SELECT 
        ups.display_name,
        ups.user_level_title,
        ups.preferred_language,
        v_email,
        v_created_at
    FROM user_profile_settings ups
    WHERE ups.user_id = v_user_id;
END;
$$;

-- Configurar RLS (Row Level Security)
ALTER TABLE user_profile_settings ENABLE ROW LEVEL SECURITY;

-- Política para leitura (usuário só vê seus próprios dados)
CREATE POLICY "Users can view own profile settings" 
ON user_profile_settings FOR SELECT 
USING (auth.uid() = user_id);

-- Política para inserção (usuário só pode criar seus próprios dados)
CREATE POLICY "Users can insert own profile settings" 
ON user_profile_settings FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Política para atualização (usuário só pode atualizar seus próprios dados)
CREATE POLICY "Users can update own profile settings" 
ON user_profile_settings FOR UPDATE 
USING (auth.uid() = user_id);

-- Política para exclusão (usuário só pode deletar seus próprios dados)
CREATE POLICY "Users can delete own profile settings" 
ON user_profile_settings FOR DELETE 
USING (auth.uid() = user_id);

-- Conceder permissões para usuários autenticados
GRANT SELECT, INSERT, UPDATE, DELETE ON user_profile_settings TO authenticated;
GRANT EXECUTE ON FUNCTION init_user_profile_settings TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_profile_settings TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_profile_settings TO authenticated;

-- Índice para performance
CREATE INDEX IF NOT EXISTS idx_user_profile_settings_user_id ON user_profile_settings(user_id);

-- Comentários para documentação
COMMENT ON TABLE user_profile_settings IS 'Configurações de perfil personalizáveis pelo usuário';
COMMENT ON COLUMN user_profile_settings.display_name IS 'Nome de exibição escolhido pelo usuário';
COMMENT ON COLUMN user_profile_settings.user_level_title IS 'Título do nível escolhido pelo usuário (ex: Estudante Intermediário)';
COMMENT ON COLUMN user_profile_settings.preferred_language IS 'Idioma preferido do aplicativo';