# Estado da migração de dados

## Já ligado ao Supabase
- Autenticação por email e palavra-passe, com cookies HttpOnly.
- Registo de conta e instituição via RPC `register_school`.
- Carregamento de membros, escola, alunos, turmas, equipa, disciplinas, avaliações, notas, propinas, documentos financeiros, sumários, presenças, ocorrências, auditoria, produtos e rotas.
- Criação de alunos e matrículas.
- Criação/actualização de avaliações e notas.
- Criação de sumários.
- Registo de pagamentos e actualização da conta de propina.

## Ainda por concluir
- Pré-inscrições: falta criar e aprovar a tabela `admission_applications` com RLS.
- Encarregados, salários, biblioteca, transporte, stock, documentos fiscais, relatórios e painel SaaS: concluir os formulários e operações de escrita específicos.
- Fluxos compostos (pagamento + recibo/factura) devem ser convertidos em RPC transaccional para evitar gravações parciais.
- Rever todos os dados demonstrativos ainda embutidos em módulos de relatório/painel.

## Segurança
- O frontend não usa localStorage/sessionStorage para guardar registos.
- A API não usa service_role; usa JWT do utilizador e chave publishable.
- As tabelas continuam protegidas por RLS; a lista de tabelas permitidas está em `functions/_shared/supabase.js`.
- Nunca publicar com dados de demonstração ou sem testar permissões por papel.
