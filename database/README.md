# Estrutura do Banco de Dados

Este diretório contém todos os arquivos relacionados ao banco de dados do projeto Listen Blue Wave.

## Estrutura de Diretórios

- `setup/`: Arquivos de configuração inicial do banco de dados
  - Scripts para criar tabelas e estruturas iniciais
  - Scripts de teste

- `migrations/`: Arquivos de migração e correções
  - Scripts para corrigir problemas específicos
  - Scripts de atualização de esquema

- `queries/`: Consultas SQL reutilizáveis
  - Consultas para perfil do usuário
  - Consultas para progresso das lições
  - Consultas para metadados das lições
  - Consultas para inicialização de dados

- `docs/`: Documentação do banco de dados
  - Instruções de configuração
  - Documentação do Supabase
  - Outros documentos relacionados

## Uso

1. Para configuração inicial do banco de dados, use os scripts em `setup/`
2. Para correções e atualizações, use os scripts em `migrations/`
3. Para consultas comuns, veja os exemplos em `queries/`
4. Para documentação e instruções, consulte `docs/`