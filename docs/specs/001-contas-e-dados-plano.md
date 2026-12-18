# Plano de Implementação — Spec 001: Contas, acesso privado e modelo de dados da Fase 1

- **Spec relacionada:** [001-contas-e-dados.md](./001-contas-e-dados.md) (aprovada em 14/12/2026)
- **Regras aplicáveis:** [01-ciclo-sdd.md](../../.agents/rules/01-ciclo-sdd.md), [02-banco.md](../../.agents/rules/02-banco.md), [03-segredos-e-acesso.md](../../.agents/rules/03-segredos-e-acesso.md), [05-interface-e-graficos.md](../../.agents/rules/05-interface-e-graficos.md), [06-historico.md](../../.agents/rules/06-historico.md), [07-git.md](../../.agents/rules/07-git.md)

---

## 1. Arquivos a criar ou alterar

### Configuração e documentação
- **Criar `.env.example`**: conterá apenas os nomes `NEXT_PUBLIC_SUPABASE_URL=` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=` (sem valores, Regra 03).
- **Alterar `.gitignore`**: manter `.env*`, `/node_modules`, `/.next/` e incluir `supabase/.temp` conforme Regra 07 (mantendo `.env.example` versionável se necessário, ou ajustando regra de exceção `!.env.example`).
- **Criar `docs/modelo-dados.md`**: documentação das tabelas, colunas, tipos, relacionamentos e políticas RLS após aplicar a migration (Regra 02).

### Banco de dados (Supabase)
- **Criar `supabase/migrations/<timestamp>_fase1_contas_e_dados.sql`**: gerada via Supabase CLI com as 4 tabelas (`perfis`, `viagens`, `orcamentos_categoria`, `gastos`), restrições (`check`, `unique`, `on delete cascade`), RLS habilitada, policies (`select`, `insert`, `update`, `delete`) e `grant` exclusivo para `authenticated`.

### Infraestrutura de acesso e sessão (Next.js 16 + `@supabase/ssr`)
- **Criar `lib/supabase/client.ts`**: cliente Supabase para Client Components usando apenas `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- **Criar `lib/supabase/server.ts`**: cliente Supabase para Server Components e Server Actions integrado com `cookies()` de `next/headers`.
- **Criar `lib/supabase/proxy.ts`**: lógica de renovação de sessão e checagem otimista de rotas no `proxy.ts`.
- **Criar `proxy.ts`** (na raiz, ao lado de `app/`): intercepta rotas privadas e redireciona visitantes não autenticados para `/login`, além de redirecionar usuárias já logadas que tentarem abrir `/login` ou `/cadastro` para `/`.
- **Criar `lib/auth/session.ts`**: camada de acesso no servidor (DAL) para validar o usuário autenticado via `supabase.auth.getUser()` e carregar o perfil (`username`), redirecionando para `/login` se inválido.
- **Criar `lib/auth/actions.ts`**: Server Actions de cadastro (`signUp` + criação do registro em `perfis`), login (`signInWithPassword`) e saída (`signOut`), tratando erros de forma amigável em português.

### Telas e componentes (mobile-first 360 px+)
- **Alterar `app/layout.tsx`**: configurar `lang="pt-BR"`, título/descrição do Viajou! e base responsiva limpa.
- **Alterar `app/globals.css`**: ajustar tokens/estilos base mobile-first se necessário mantendo Tailwind v4.
- **Alterar `app/page.tsx`**: área privada inicial (`/`) protegida por sessão no servidor, utilizando `<Suspense>` (obrigatório com `cacheComponents: true` em `next.config.ts`) para exibir cabeçalho com `username`, botão "Sair", lista de viagens da usuária e estado vazio convidando a criar a primeira viagem.
- **Criar `app/login/page.tsx`** e **`components/auth/login-form.tsx`**: formulário de login (e-mail e senha) com estados vazio, carregando, erro e link para `/cadastro`.
- **Criar `app/cadastro/page.tsx`** e **`components/auth/cadastro-form.tsx`**: formulário de cadastro (`username` único e definitivo, e-mail e senha mínima de 6 caracteres) com estados vazio, carregando, erro e link para `/login`.
- **Criar `components/auth/logout-button.tsx`**: botão de saída com altura mínima de 44 px e estado carregando.
- **Criar `components/viagens/lista-viagens.tsx`**: componente de exibição da lista de viagens e do estado vazio ("Criar primeira viagem") na tela inicial privada.

---

## 2. Pacotes a instalar

- **`@supabase/supabase-js`** e **`@supabase/ssr`**: SDK oficial do Supabase e integração SSR baseada em cookies para Next.js 16.
- *(O CLI do Supabase será usado via `npx.cmd supabase ...`, sem precisar instalar globalmente caso já baixe sob demanda, ou instalado como devDependency se necessário no projeto.)*

---

## 3. Migrations

1. **`fase1_contas_e_dados`** (criada com `npx.cmd supabase migration new fase1_contas_e_dados`):
   - Cria `public.perfis`, `public.viagens`, `public.orcamentos_categoria` e `public.gastos`.
   - Define `user_id uuid not null references auth.users(id) on delete cascade default auth.uid()` em todas elas.
   - Aplica `check` nas listas fixas de categorias (`hospedagem`, `transporte`, `comida`, `passeios`, `compras`) e moedas (`BRL`, `ARS`, `CLP`, `UYU`, `USD`, `EUR`), além de validações de datas e valores.
   - Habilita RLS (`enable row level security`) nas 4 tabelas.
   - Cria policies de `select`, `insert`, `update` e `delete` com `auth.uid() = user_id` (e verificação de posse de `viagem_id` nas tabelas filhas `orcamentos_categoria` e `gastos`).
   - Concede `grant select, insert, update, delete` apenas para `authenticated` e garante que `anon` não tenha permissões.
   - Antes de aplicar com `npx.cmd supabase db push`, será apresentado o resumo em linguagem simples aguardando a aprovação explícita `"aprovo a migration"`.

---

## 4. Variáveis de ambiente

- `.env.local` (já criado, preenchido diretamente por você, ignorado pelo Git):
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `.env.example` (versionado no Git, apenas os nomes sem valores).
- Nenhuma variável `service_role` ou chave legada `eyJ...` será usada.

---

## 5. Comandos previstos (todos explicados e aprovados antes de rodar)

1. `npm.cmd install @supabase/supabase-js @supabase/ssr` — instala os pacotes do Supabase.
2. `npx.cmd supabase init` (se a pasta `supabase/` ainda não existir) — inicializa a estrutura local de migrations.
3. `npx.cmd supabase login` / `npx.cmd supabase link --project-ref <ref>` — vincula o projeto local ao projeto remoto no Supabase (senha do banco digitada por você no terminal, se solicitada).
4. `npx.cmd supabase migration new fase1_contas_e_dados` — cria o arquivo SQL da migration.
5. `npx.cmd supabase db push` — aplica a migration no Supabase remoto (somente após `"aprovo a migration"`).
6. `npm.cmd run build` (ou `node .\node_modules\next\dist\bin\next build` caso o `&` no caminho `OneDrive - Instituto J&F` quebre o wrapper `.cmd`) — valida build de produção sem erros.

---

## 6. Riscos e mitigações

| Risco | Impacto | Mitigação |
| :--- | :--- | :--- |
| **`cacheComponents: true` em `next.config.ts`** | Next.js 16 falha no build se `cookies()` (leitura de sessão) for chamado fora de uma fronteira `<Suspense>`. | Isolar a leitura de sessão/dados privados em componentes assíncronos envolvidos por `<Suspense>` na página inicial e usar `proxy.ts` apenas para checagem de cookie/redirecionamento leve. |
| **Objetos criados manualmente no Supabase antes da migration** | Você comentou que "RLS já está configurado no Supabase"; se já existirem tabelas ou policies manuais no banco remoto, o `db push` pode dar conflito. | Antes de rodar `db push`, conferir o estado do remoto (ou inspecionar via `supabase db pull` / status) para garantir que a migration reflita e versione o estado real sem perder nada e seguindo a Regra 02. |
| **Falha no `insert` em `perfis` por `username` duplicado após `signUp`** | Se `auth.signUp` criar a conta no Auth mas o `insert` em `perfis` falhar por `username` já existente (erro `23505`), a usuária ficaria autenticada sem perfil. | Tratar o caso de conta sem perfil: se o `insert` em `perfis` retornar unicidade violada, informar claramente na tela para escolher outro `username` enquanto a sessão já existente conclui o preenchimento do perfil (sem `service_role` e sem precisar recriar usuário). |
| **Caminho da pasta no Windows contém `&` (`OneDrive - Instituto J&F`)** | Wrappers `node_modules/.bin/*.cmd` falham no `cmd.exe` ao chamar `next`. | Usar `npm.cmd`/`npx.cmd` para npm/supabase e, se `npm.cmd run build` falhar pelo `&` no `next.cmd`, executar `node .\node_modules\next\dist\bin\next build` para validar o build (ou mover o projeto para caminho sem `&`). |
| **Botão voltar / cache do navegador após logout** | Ao clicar em voltar após sair, o navegador pode mostrar uma cópia em cache visual da tela anterior. | Validar sessão no servidor a cada requisição/ação e forçar atualização (`router.refresh()` / redirecionamento pelo servidor) ao encerrar a sessão. |
