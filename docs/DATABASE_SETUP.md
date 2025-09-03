# Configuração do Banco de Dados - Sistema de Estatísticas

Este documento contém as instruções para configurar o banco de dados Supabase com todas as funcionalidades de estatísticas, progresso e gamificação.

## 📋 Pré-requisitos

1. **Conta no Supabase** - Acesse [supabase.com](https://supabase.com)
2. **Token MCP atualizado** - Use o token: `sbp_86aa6782adcd249b609319abd0aa7058720bffa3`
3. **Projeto Supabase configurado**

## 🗄️ Estrutura do Banco de Dados

O sistema utiliza as seguintes tabelas principais:

### 1. `user_progress` - Progresso por lição/track
- Armazena progresso individual por segmento
- Rastreia tempo gasto e precisão
- Histórico de tentativas

### 2. `lesson_statistics` - Estatísticas de lições concluídas  
- Dados de conclusão de lições
- Pontos earned, accuracy, tempo total
- Histórico de performance

### 3. `user_xp` - Sistema de XP e níveis
- XP total do usuário
- Nível atual e progresso para próximo nível
- Lições concluídas e tempo total de estudo

### 4. `study_streak` - Sequência de estudos
- Sequência atual e maior sequência
- Dias totais de estudo
- Controle de continuidade

### 5. `session_history` - Histórico de sessões
- Registro detalhado de cada sessão de estudo
- Duração, pontos ganhos, accuracy

### 6. `user_favorites` - Lições favoritas
- Sistema de favoritos do usuário

## 🚀 Instruções de Configuração

### Passo 1: Executar Scripts Principais

No **SQL Editor** do Supabase, execute os seguintes scripts **na ordem**:

#### 1.1 Criar Tabelas Principais
```sql
-- Copie e cole o conteúdo completo do arquivo abaixo:
-- (Ver seção "Scripts SQL" neste documento)
```

#### 1.2 Configurar Triggers e Funções
```sql
-- Copie e cole o conteúdo do arquivo sql/init_user_data.sql
-- (Ver seção "Scripts SQL" neste documento)
```

### Passo 2: Verificar RLS (Row Level Security)

Certifique-se de que todas as tabelas têm RLS habilitado:

```sql
-- Verificar se RLS está ativo
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('user_progress', 'lesson_statistics', 'user_xp', 'study_streak', 'session_history', 'user_favorites');
```

### Passo 3: Testar Configuração

Execute este comando para verificar se tudo está funcionando:

```sql
-- Testar função de estatísticas
SELECT * FROM get_current_user_statistics();
```

## 📊 Funcionalidades Implementadas

### ✅ Sistema de Progresso
- [x] Rastreamento de progresso por lição
- [x] Salvamento automático a cada 30 segundos
- [x] Tempo gasto por segmento
- [x] Histórico de tentativas

### ✅ Sistema de XP e Níveis
- [x] Ganho de XP por lição concluída
- [x] Cálculo automático de níveis
- [x] Progressão baseada em performance

### ✅ Sistema de Sequência (Streak)
- [x] Contador de dias consecutivos
- [x] Maior sequência alcançada
- [x] Reset automático quando não estuda

### ✅ Estatísticas Detalhadas
- [x] Tempo total de estudo
- [x] Lições concluídas
- [x] Accuracy média
- [x] Pontos totais

### ✅ Interface Atualizada
- [x] Perfil com dados reais do banco
- [x] Barra de progresso em tempo real nas lições
- [x] Salvamento automático de conclusões

## 🔧 Scripts SQL

### Script Principal - Tabelas e Índices

```sql
-- 1. Tabela de progresso do usuário por lição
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

-- 2. Tabela de estatísticas de lições concluídas
CREATE TABLE lesson_statistics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL,
    completion_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    total_time_seconds INTEGER NOT NULL,
    accuracy_percentage REAL NOT NULL,
    points_earned INTEGER NOT NULL,
    correct_answers INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    difficulty_level VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Tabela de pontos XP do usuário
CREATE TABLE user_xp (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    total_xp INTEGER DEFAULT 0,
    current_level INTEGER DEFAULT 1,
    xp_for_next_level INTEGER DEFAULT 100,
    lessons_completed INTEGER DEFAULT 0,
    total_study_time_seconds INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- 4. Tabela de sequência de estudos (streak)
CREATE TABLE study_streak (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_study_date DATE,
    streak_start_date DATE,
    total_study_days INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- 5. Tabela de histórico de sessões de estudo
CREATE TABLE session_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL,
    session_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    session_end TIMESTAMP WITH TIME ZONE,
    duration_seconds INTEGER,
    tracks_completed INTEGER DEFAULT 0,
    points_earned INTEGER DEFAULT 0,
    accuracy_percentage REAL DEFAULT 0.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Tabela para favoritos (caso não exista)
CREATE TABLE IF NOT EXISTS user_favorites (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, lesson_id)
);

-- Índices para performance
CREATE INDEX idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX idx_user_progress_lesson_id ON user_progress(lesson_id);
CREATE INDEX idx_lesson_statistics_user_id ON lesson_statistics(user_id);
CREATE INDEX idx_lesson_statistics_completion_date ON lesson_statistics(completion_date);
CREATE INDEX idx_study_streak_user_id ON study_streak(user_id);
CREATE INDEX idx_session_history_user_id ON session_history(user_id);
CREATE INDEX idx_session_history_session_start ON session_history(session_start);
CREATE INDEX idx_user_favorites_user_id ON user_favorites(user_id);

-- Triggers para atualizar campos updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_progress_updated_at BEFORE UPDATE ON user_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_xp_updated_at BEFORE UPDATE ON user_xp
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_study_streak_updated_at BEFORE UPDATE ON study_streak
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS (Row Level Security) para segurança
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_xp ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_streak ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_favorites ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para permitir que usuários acessem apenas seus próprios dados
CREATE POLICY "Users can view own progress" ON user_progress
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own statistics" ON lesson_statistics
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own XP" ON user_xp
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own streak" ON study_streak
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own session history" ON session_history
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own favorites" ON user_favorites
    FOR ALL USING (auth.uid() = user_id);
```

### Script de Inicialização e Funções

```sql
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
```

## 🆕 ATUALIZAÇÃO: Sistema de Progresso Diário

### Script Adicional - Progresso Diário e Semanal

Execute este script **após** os scripts principais para habilitar o progresso diário:

```sql
-- COPIE E COLE O CONTEÚDO DO ARQUIVO sql/daily_progress.sql
-- (Ver arquivo sql/daily_progress.sql para o script completo)
```

### Funcionalidades Adicionadas

- ✅ **Progresso Diário**: Meta de 800 pontos por dia (1 lição)
- ✅ **Estatísticas Semanais Reais**: Dados da semana atual
- ✅ **Home Page Atualizada**: Dados reais do banco
- ✅ **Cada lição vale 800 pontos fixos**

## 🎯 Próximos Passos

1. **Execute os scripts principais** no SQL Editor do Supabase
2. **Execute o script de progresso diário** (sql/daily_progress.sql)
3. **Teste o cadastro** de um novo usuário para verificar se os dados iniciais são criados
4. **Complete uma lição** para testar o sistema de XP e progresso diário
5. **Verifique a Home** para confirmar que as estatísticas em tempo real estão funcionando
6. **Verifique o perfil** para confirmar que as estatísticas estão sendo exibidas corretamente

## 🔍 Troubleshooting

### Problema: Dados não aparecem no perfil
- Verifique se o usuário está logado
- Confirme se as tabelas foram criadas corretamente
- Teste a função `get_current_user_statistics()`

### Problema: Erro de permissão
- Verifique se as políticas RLS estão configuradas
- Confirme se o usuário tem permissão nas tabelas

### Problema: Triggers não funcionam
- Verifique se as funções foram criadas corretamente
- Confirme se os triggers estão ativos na tabela `auth.users`

## 📞 Suporte

Se encontrar problemas, verifique:
1. Console do navegador para erros JavaScript
2. Logs do Supabase para erros de banco de dados
3. Network tab para verificar requisições

---

✅ **Configuração concluída!** Agora sua aplicação tem um sistema completo de estatísticas e gamificação! 