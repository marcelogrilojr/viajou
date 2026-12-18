# Regra 02 — Banco de dados (Supabase)

## Migrations
- Toda mudança de estrutura (tabela, coluna, tipo, função, policy, grant) é feita por migration: npx supabase migration new nome_descritivo.
- Nunca altere estrutura pelo painel ou pelo SQL Editor. Nunca edite uma migration já aplicada: crie outra.
- Antes de aplicar, mostre um resumo em linguagem simples (o que cria, quem pode acessar) e espere eu escrever "aprovo a migration". Depois: npx supabase db push.
- Depois de cada migration aplicada, atualize docs/modelo-dados.md.

## Dados por usuário
- Toda tabela com dados do usuário tem user_id uuid not null references auth.users(id) on delete cascade, com default auth.uid().
- Toda tabela nova, na mesma migration: enable row level security; policies de select, insert, update e delete com auth.uid() = user_id; grant para o papel authenticated.
- O papel anon não recebe grant em tabelas com dados de usuário.
- O user_id nunca vem do formulário ou do navegador.
- Tabelas filhas (ex.: gastos de uma viagem) também têm user_id e RLS própria.

## Tipos e nomes
- Nomes em português, snake_case, sem acentos. id uuid default gen_random_uuid().
- Dinheiro: numeric(12,2). Taxas de câmbio: numeric(18,8). Datas: date. Momentos: timestamptz (criado_em default now()).
- Listas fixas (categorias, moedas aceitas) com check ou enum, nunca texto livre.
- Nada de seed com dados de usuário: dados de exemplo são criados pelo próprio app, para o usuário logado.