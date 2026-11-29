# KANAWASOFT SCHOOL

Sistema SaaS de gestão escolar. Repositório oficial: https://github.com/kanawasoft-dev/kanawasoft.school

## Estrutura atual

- `index.html`: ponto único de entrada da aplicação.
- `app.js`: módulos e interface principal.
- `styles.css`: identidade visual e estilos.
- `app/data-api.js`: cliente HTTP da API, sem persistência de dados de negócio no navegador.
- `functions/api/`: API serverless do Cloudflare Pages.
- `functions/_shared/supabase.js`: autenticação, cookies seguros, validação e acesso comum.
- `docs/`: arquitectura, configuração e estado de integração.

## Supabase

Project ref: `ylgwrytccmtcjedlzwlq`

Configurar no Cloudflare Pages > Settings > Variables and Secrets, tanto em Production como em Preview:

- `SUPABASE_URL` = URL do projeto Supabase.
- `SUPABASE_PUBLISHABLE_KEY` = chave publishable do projeto (guardar como secret binding).

Não configurar nem expor `service_role` ou qualquer secret key no frontend. A API usa a chave publishable e o JWT do utilizador autenticado; as permissões por escola são aplicadas pelo RLS do PostgreSQL.

## Rotas API

- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/session`
- `POST /api/auth/logout`
- `GET|POST /api/data/:table`
- `GET|PATCH|DELETE /api/data/:table/:id`

As rotas de dados exigem sessão autenticada. Os tokens ficam em cookies Secure, HttpOnly e SameSite=Lax. As operações de escrita exigem origem same-origin. O acesso às tabelas é limitado por lista permitida e continua sujeito às políticas RLS do Supabase.

## Domínio

Domínio oficial: https://school.kanawasoft.shop

O domínio já está associado ao projeto Cloudflare Pages `kanawasoft-school-pro`; é necessário existir um deployment para servir a aplicação.

## Estado

A base Supabase existente contém as migrações e tabelas do sistema, com RLS activado. A autenticação, carregamento do contexto da instituição e operações de criação de alunos, notas, sumários e pagamentos já usam `window.KanawaAPI`. Os restantes formulários ainda devem ser revistos módulo a módulo antes de produção. Pré-inscrições continuam bloqueadas até existir uma tabela oficial para esse fluxo. Não usar dados de demonstração como dados de escola.
