-- =================================================================
-- SCRIPT DE TESTE PARA VERIFICAR AS FUNÇÕES DO BANCO
-- Execute este script no Supabase SQL Editor após implementar o sistema
-- =================================================================

-- 1. TESTAR FUNÇÃO DE CONCLUSÃO DE LIÇÃO
SELECT 'Testando record_lesson_completion_with_daily_progress...' as test_name;

SELECT record_lesson_completion_with_daily_progress(
    1,                          -- lesson_id
    'Teste - Lição 1',         -- lesson_title  
    120,                       -- tempo em segundos (2 minutos)
    85.5,                      -- accuracy (85.5%)
    7,                         -- acertos
    8,                         -- total de questões
    25                         -- palavras aprendidas
);

-- 2. TESTAR FUNÇÃO DE ESTATÍSTICAS DO USUÁRIO
SELECT 'Testando get_user_statistics...' as test_name;
SELECT * FROM get_user_statistics();

-- 3. TESTAR FUNÇÃO DE PROGRESSO DIÁRIO
SELECT 'Testando get_daily_progress...' as test_name;
SELECT * FROM get_daily_progress();

-- 4. TESTAR FUNÇÃO DE ESTATÍSTICAS SEMANAIS
SELECT 'Testando get_weekly_statistics...' as test_name;
SELECT * FROM get_weekly_statistics();

-- 5. TESTAR FUNÇÃO DE GRÁFICO SEMANAL
SELECT 'Testando get_weekly_progress_chart...' as test_name;
SELECT * FROM get_weekly_progress_chart();

-- 6. VERIFICAR DADOS SALVOS NAS TABELAS
SELECT 'Verificando dados em user_statistics...' as test_name;
SELECT 
    licoes_concluidas,
    tempo_total_seconds,
    sequencia_atual,
    xp_pontos,
    nivel_atual
FROM user_statistics 
WHERE user_id = auth.uid();

SELECT 'Verificando dados em lesson_attempts...' as test_name;
SELECT 
    lesson_id,
    lesson_title,
    tempo_gasto_seconds,
    accuracy_percentage,
    xp_earned,
    completed_at
FROM lesson_attempts 
WHERE user_id = auth.uid()
ORDER BY completed_at DESC
LIMIT 5;

SELECT 'Verificando dados em daily_progress...' as test_name;
SELECT 
    date,
    points_earned,
    lessons_completed,
    completion_percentage,
    is_goal_achieved
FROM daily_progress 
WHERE user_id = auth.uid()
ORDER BY date DESC
LIMIT 7;

-- 7. TESTAR MÚLTIPLAS CONCLUSÕES PARA VERIFICAR STREAK
SELECT 'Simulando mais conclusões para testar streak...' as test_name;

-- Simular conclusão de ontem (se quiser testar streak)
-- DESCOMENTE AS LINHAS ABAIXO PARA TESTAR:

-- INSERT INTO lesson_daily_check (user_id, data_conclusao, lessons_completed_today)
-- VALUES (auth.uid(), CURRENT_DATE - INTERVAL '1 day', 1);

-- Simular conclusão de anteontem
-- INSERT INTO lesson_daily_check (user_id, data_conclusao, lessons_completed_today)  
-- VALUES (auth.uid(), CURRENT_DATE - INTERVAL '2 days', 1);

-- 8. VERIFICAR RLS (ROW LEVEL SECURITY)
SELECT 'Testando RLS - deve mostrar apenas dados do usuário atual...' as test_name;
SELECT COUNT(*) as total_records FROM user_statistics;
SELECT COUNT(*) as total_records FROM lesson_attempts;
SELECT COUNT(*) as total_records FROM daily_progress;

-- 9. VERIFICAR TRIGGER DE INICIALIZAÇÃO
SELECT 'Verificando se trigger de inicialização funcionou...' as test_name;
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM user_statistics WHERE user_id = auth.uid()) 
        THEN 'OK - Usuário tem estatísticas iniciais'
        ELSE 'ERRO - Usuário não tem estatísticas iniciais'
    END as status;

-- 10. PERFORMANCE TEST
SELECT 'Testando performance das funções...' as test_name;
\timing on

-- Medir tempo das funções principais
SELECT * FROM get_user_statistics();
SELECT * FROM get_daily_progress();
SELECT * FROM get_weekly_statistics();
SELECT * FROM get_weekly_progress_chart();

\timing off

-- =================================================================
-- RESULTADOS ESPERADOS:
-- =================================================================

/*
✅ SUCESSO SE:
1. record_lesson_completion_with_daily_progress retorna JSON com success=true
2. get_user_statistics retorna pelo menos 1 linha com dados
3. get_daily_progress retorna dados do dia atual
4. get_weekly_statistics retorna dados da semana
5. get_weekly_progress_chart retorna 7 linhas (7 dias da semana)
6. Tabelas contêm dados após a conclusão
7. RLS funciona (só vê dados do próprio usuário)
8. Trigger de inicialização criou estatísticas básicas

❌ ERRO SE:
- Qualquer função retorna erro 404 (função não existe)
- Erro 403/unauthorized (problema com RLS ou autenticação)  
- Dados não aparecem nas tabelas
- Funções retornam dados vazios quando deveriam ter dados
*/

-- =================================================================
-- DICAS PARA DEPURAÇÃO:
-- =================================================================

/*
🔍 SE ALGO DER ERRADO:

1. Verifique se está logado:
   SELECT auth.uid(); -- deve retornar um UUID, não null

2. Verifique se as tabelas existem:
   \dt user_statistics lesson_attempts daily_progress

3. Verifique se as funções existem:
   \df record_lesson_completion_with_daily_progress

4. Verifique permissões RLS:
   SELECT * FROM pg_policies WHERE tablename = 'user_statistics';

5. Monitor logs no Supabase Dashboard > Logs
*/ 