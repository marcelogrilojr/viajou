# Tarefas — Spec 001: Contas, acesso privado e modelo de dados da Fase 1

- **Spec relacionada:** [001-contas-e-dados.md](./001-contas-e-dados.md)
- **Plano relacionado:** [001-contas-e-dados-plano.md](./001-contas-e-dados-plano.md)

---

## Lista de tarefas

- [x] **1. Preparar arquivos de ambiente e ignore**
  Criar `.env.example` (apenas com os nomes `NEXT_PUBLIC_SUPABASE_URL=` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=`) e conferir/ajustar `.gitignore` para garantir que `.env.local`, `node_modules`, `.next` e `supabase/.temp` sejam ignorados (mantendo `.env.example` visível ao Git).

- [x] **2. Instalar dependências do Supabase**
  Explicar o comando e instalar `@supabase/supabase-js` e `@supabase/ssr` no projeto.

- [x] **3. Inicializar/vincular Supabase CLI e gerar migration**
  Inicializar a pasta `supabase/` (se necessário), vincular o projeto remoto no Supabase CLI (conferindo se há tabelas prévias no remoto) e criar a migration `fase1_contas_e_dados` com as tabelas `perfis`, `viagens`, `orcamentos_categoria` e `gastos`, suas constraints, RLS e grants.

- [x] **4. Aprovar e aplicar a migration + documentar modelo de dados**
  Apresentar o resumo em linguagem simples da migration, aguardar `"aprovo a migration"`, executar `npx.cmd supabase db push` e criar `docs/modelo-dados.md`.

- [x] **5. Configurar clientes Supabase e `proxy.ts` (Next.js 16)**
  Criar `lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/supabase/proxy.ts` e o arquivo raiz `proxy.ts` protegendo rotas privadas (`/`) e redirecionando usuárias já autenticadas para fora de `/login` e `/cadastro`.

- [x] **6. Implementar camada de sessão e Server Actions de autenticação**
  Criar `lib/auth/session.ts` (verificação no servidor via `getUser()` + busca de perfil) e `lib/auth/actions.ts` (cadastro com `e-mail`, `senha` e `username` único/definitivo, login com `e-mail` e `senha`, e logout).

- [x] **7. Implementar telas de Cadastro (`/cadastro`) e Login (`/login`)**
  Atualizar `app/layout.tsx` (`pt-BR`) e criar as páginas e formulários client-side mobile-first (360 px+, botões >= 44 px) com estados vazio, carregando, erro e sucesso.

- [x] **8. Implementar área privada inicial (`/`)**
  Criar `components/auth/logout-button.tsx`, `components/viagens/lista-viagens.tsx` e atualizar `app/page.tsx` usando `<Suspense>` (compatível com `cacheComponents: true`), exibindo `username`, botão "Sair", lista de viagens da conta logada e visualização convidando a criar a primeira viagem no estado vazio.

- [x] **9. Validar build de produção e testar critérios de aceite (CA-01 a CA-07)**
  Executar build sem erros e fornecer o roteiro passo a passo para você validar cada critério de aceite com duas contas diferentes (Conta A e Conta B).

- [x] **10. Encerramento da spec (Histórico, AGENTS.md e Git)**
  Criar o registro em `docs/historico/`, atualizar a seção "Estado atual" de `AGENTS.md` e preparar o resumo pré-commit (aguardando `"autorizo o commit"`).
