-- Função para inicializar dados do usuário quando ele se cadastra
CREATE OR REPLACE FUNCTION init_user_data()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Inserir dados iniciais de XP
    INSERT INTO user_xp (user_id, total_xp, current_level, xp_for_next_level, lessons_completed, total_study_time_seconds)
    VALUES (NEW.id, 0, 1, 100, 0, 0);
    
    -- Inserir dados iniciais de streak
    INSERT INTO study_streak (user_id, current_streak, longest_streak, total_study_days)
    VALUES (NEW.id, 0, 0, 0);
    
    RETURN NEW;
END;
$$;

-- Criar trigger que executa a função quando um novo usuário é criado
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION init_user_data();

-- Função para atualizar XP e nível automaticamente
CREATE OR REPLACE FUNCTION update_user_level()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Calcular novo nível baseado no XP total
    NEW.current_level = FLOOR(NEW.total_xp / 100) + 1;
    
    -- Calcular XP necessário para o próximo nível
    NEW.xp_for_next_level = (NEW.current_level * 100) - NEW.total_xp;
    
    RETURN NEW;
END;
$$;

-- Criar trigger para atualizar nível automaticamente quando XP muda
DROP TRIGGER IF EXISTS update_level_on_xp_change ON user_xp;
CREATE TRIGGER update_level_on_xp_change
    BEFORE UPDATE ON user_xp
    FOR EACH ROW 
    WHEN (OLD.total_xp IS DISTINCT FROM NEW.total_xp)
    EXECUTE FUNCTION update_user_level();

-- View para estatísticas consolidadas do usuário
CREATE OR REPLACE VIEW user_statistics_view AS
SELECT 
    u.id as user_id,
    u.email,
    COALESCE(x.total_xp, 0) as total_xp,
    COALESCE(x.current_level, 1) as current_level,
    COALESCE(x.lessons_completed, 0) as lessons_completed,
    COALESCE(x.total_study_time_seconds, 0) as total_study_time_seconds,
    COALESCE(s.current_streak, 0) as current_streak,
    COALESCE(s.longest_streak, 0) as longest_streak,
    COALESCE(s.total_study_days, 0) as total_study_days,
    COALESCE(
        (SELECT ROUND(AVG(accuracy_percentage), 2) 
         FROM lesson_statistics ls 
         WHERE ls.user_id = u.id), 
        0
    ) as average_accuracy,
    COALESCE(
        (SELECT COUNT(*) 
         FROM lesson_statistics ls 
         WHERE ls.user_id = u.id), 
        0
    ) as total_sessions
FROM auth.users u
LEFT JOIN user_xp x ON x.user_id = u.id
LEFT JOIN study_streak s ON s.user_id = u.id;

-- Conceder permissões para a view
GRANT SELECT ON user_statistics_view TO authenticated;

-- RLS para a view
ALTER VIEW user_statistics_view SET (security_invoker = true);

-- Função para obter estatísticas do usuário atual
CREATE OR REPLACE FUNCTION get_current_user_statistics()
RETURNS TABLE (
    total_xp INTEGER,
    current_level INTEGER,
    lessons_completed INTEGER,
    total_study_time_seconds INTEGER,
    current_streak INTEGER,
    longest_streak INTEGER,
    total_study_days INTEGER,
    average_accuracy NUMERIC,
    total_sessions BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        usv.total_xp,
        usv.current_level,
        usv.lessons_completed,
        usv.total_study_time_seconds,
        usv.current_streak,
        usv.longest_streak,
        usv.total_study_days,
        usv.average_accuracy,
        usv.total_sessions
    FROM user_statistics_view usv
    WHERE usv.user_id = auth.uid();
END;
$$;

-- Conceder permissões para a função
GRANT EXECUTE ON FUNCTION get_current_user_statistics() TO authenticated; 