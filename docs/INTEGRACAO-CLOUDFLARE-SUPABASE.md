# Ligação Cloudflare Pages + Supabase

## Ambiente

Definir `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` em Production e Preview no projecto Pages `kanawasoft-school-pro`. Não usar service-role/secret keys.

## Sessão

O login é tratado em `/api/auth/login`. O access token e o refresh token são guardados em cookies Secure, HttpOnly e SameSite=Lax. O browser nunca recebe os tokens nem guarda registos de negócio em localStorage/sessionStorage.

## Dados

A API encaminha as operações para o PostgREST usando o JWT da sessão do utilizador. As políticas RLS da base de dados determinam a escola e as linhas acessíveis. A lista de tabelas é fechada em `functions/_shared/supabase.js`.

## Atenção à interface

A interface original ainda usa arrays de demonstração em memória. A API está preparada, mas cada formulário/módulo tem de ser ligado à tabela e às colunas reais antes de declarar a aplicação pronta para produção. Não inserir dados de demonstração no Supabase.
