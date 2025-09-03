# Configuração do Banco de Dados - ListenUp

## Problemas Identificados

Os seguintes erros estavam ocorrendo devido à falta de tabelas e funções no banco de dados:

- ❌ `get_daily_progress` (404 - função não existe)
- ❌ `get_weekly_statistics` (404 - função não existe) 
- ❌ `get_weekly_progress_chart` (404 - função não existe)
- ❌ `record_lesson_completion_with_daily_progress` (406 - problemas de permissão)

## Solução

Execute o script `database_setup.sql` no Supabase SQL Editor para:

1. **Criar tabelas necessárias:**
   - `daily_progress` - Progresso diário do usuário
   - `weekly_statistics` - Estatísticas semanais

2. **Criar funções SQL:**
   - `get_daily_progress()` - Buscar progresso do dia atual
   - `get_weekly_statistics()` - Buscar estatísticas da semana
   - `get_weekly_progress_chart()` - Dados para gráfico semanal
   - `record_lesson_completion_with_daily_progress()` - Salvar conclusão de lição

3. **Configurar segurança:**
   - Habilitar RLS (Row Level Security)
   - Criar políticas de acesso por usuário
   - Adicionar índices para performance

## Passos para Executar

1. Acesse o **Supabase Dashboard**
2. Vá para **SQL Editor**
3. Copie todo o conteúdo do arquivo `database_setup.sql`
4. Cole no editor e clique em **Run**
5. Verifique se todas as queries executaram sem erro

## O que será resolvido

Após executar o script, os seguintes dados começarão a funcionar:

- ✅ **Lições Concluídas** - Contará corretamente
- ✅ **Tempo de Estudo** - Acumulará o tempo total
- ✅ **Pontos XP** - Sistema de pontuação funcionando
- ✅ **Progresso Diário** - Meta de 100 pontos por dia
- ✅ **Estatísticas Semanais** - Visão geral da semana
- ✅ **Gráfico de Progresso** - Dados para visualização

## Sistema de Pontuação

- **800 pontos** por lição concluída
- **Meta diária:** 100 pontos
- **Nível:** Calculado a cada 100 XP (Nível = XP ÷ 100 + 1)

## Estrutura de Dados

### daily_progress
- Armazena progresso diário de cada usuário
- Meta de pontos, pontos ganhos, lições concluídas
- Porcentagem de conclusão da meta diária

### weekly_statistics  
- Consolidação semanal dos dados
- Total de lições, tempo, pontos da semana
- Dias com atividade e média de conclusão

### Funções criadas
- Todas com `SECURITY DEFINER` para acesso seguro
- Políticas RLS para isolamento por usuário
- Otimizadas com índices para performance 