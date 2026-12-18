# ADR 0003 — Login e isolamento de dados por usuário

**Status:** Aprovado em 14/12/2026  
**Data:** 14/12/2026  
**Documentos relacionados:** [briefing.md](../briefing.md), [visao.md](../visao.md), [02-banco.md](../../.agents/rules/02-banco.md), [03-segredos-e-acesso.md](../../.agents/rules/03-segredos-e-acesso.md)

---

## Contexto

O briefing estabelece que cada participante do grupo tem sua própria conta e que **"as minhas viagens e os meus gastos são meus"**, além de prever autenticação por e-mail e senha no Supabase Auth. Na Fase 1, não há divisão de despesas entre usuários nem compartilhamento de roteiros (que entra apenas na Fase 2, e mesmo assim sem mostrar gastos).

Também fazem parte das restrições do projeto:
- Uso de `@supabase/ssr` com sessão em cookies (Regra 03).
- Proibição de usar a secret key (`service_role`) no projeto (Regra 03).
- Isolamento no banco via `user_id` vinculado a `auth.users(id)` e Row Level Security (RLS) (Regra 02).
- Recuperação de senha por e-mail e aviso de privacidade/exclusão de conta (LGPD) ficam apenas na Fase 2, pois dependem de serviço de e-mail próprio (briefing).

---

## Decisão

1. **Autenticação com Supabase Auth (e-mail e senha) e cookies HTTP:**
   - O login e o cadastro usarão **e-mail e senha** via Supabase Auth, com política mínima de **6 caracteres** e sem regras complexas.
   - O cadastro também solicitará um **`username` único** por usuária.
   - A integração no Next.js 16 usará `@supabase/ssr` mantendo a sessão em cookies.
   - Todas as rotas privadas serão protegidas no `proxy.ts` (Next 16) e cada Server Component / Server Action / Route Handler privado conferirá o usuário autenticado no servidor antes de ler ou gravar dados.

2. **Isolamento estrito de dados por usuário no PostgreSQL (RLS):**
   - Toda tabela com dados de usuário (incluindo tabelas filhas, como categorias e gastos de uma viagem) terá a coluna `user_id uuid not null references auth.users(id) on delete cascade default auth.uid()`.
   - O `user_id` nunca será aceito do formulário ou do navegador.
   - Todas as tabelas terão **Row Level Security (RLS)** habilitada na mesma migration de criação, com políticas explícitas de `select`, `insert`, `update` e `delete` restringindo acesso a `auth.uid() = user_id`, `grant` apenas para o papel `authenticated` e nenhum acesso para `anon`.

3. **Confirmação de e-mail desligada durante o desenvolvimento:**
   - Durante a Fase 1 (desenvolvimento e testes locais/de validação, inclusive utilizando e-mails reais em ambiente de teste), a confirmação obrigatória de e-mail no Supabase Auth permanecerá **desligada**.
   - **Motivo:** permitir criação imediata de contas de teste e fluxo contínuo de login sem exigir configuração de SMTP próprio nem consumir o limite restrito de envio de e-mails padrão do Supabase Auth antes da Fase 2.
   - **Risco conhecido:** com a confirmação desligada, qualquer pessoa consegue registrar uma conta informando um endereço de e-mail que não lhe pertence (ou um e-mail inválido/inexistente), abrindo brecha para contas falsas/spam, impedindo garantir que o e-mail cadastrado é real e inviabilizando comunicação confiável com a usuária.
   - **Condição obrigatória para religar antes de abrir ao público:** a confirmação de e-mail **deverá ser religada** nas configurações do Supabase Auth **antes de abrir o aplicativo para usuários reais em produção**, juntamente com a configuração de um provedor/SMTP de e-mail próprio e confiável (alinhado à entrega da recuperação de senha por e-mail e das adequações de LGPD previstas para a Fase 2).

---

## Alternativas consideradas

- **Login social (Google OAuth) ou Magic Link:** facilitaria o acesso, mas foge da restrição explícita do briefing (e-mail e senha) e o Magic Link dependeria de envio confiável de e-mail desde o dia 1.
- **Confirmação de e-mail ligada desde o início com o mailer padrão do Supabase:** evitaria criação de contas com e-mails não verificados, mas o mailer gratuito padrão do Supabase possui limite muito baixo de envios/hora e exige fluxo extra de e-mail real para cada conta fictícia de teste na Fase 1.
- **Filtrar `user_id` apenas no código da aplicação (sem RLS) ou usar `service_role`:** rejeitado por violar a Regra 02 e a Regra 03 e criar risco de vazamento entre contas caso uma consulta esqueça o filtro `WHERE user_id = ...`.

---

## Consequências

### Positivas
- Garantia em nível de banco de dados (RLS) de que nenhuma usuária acessa viagens ou gastos de outra conta.
- Arquitetura segura sem `service_role` exposta ou necessária no servidor da aplicação.
- Ciclo ágil de desenvolvimento e testes locais na Fase 1 sem bloqueios de entrega de e-mail.

### Negativas e riscos
- **Risco temporário em desenvolvimento:** impossibilidade de confiar na titularidade do e-mail enquanto a confirmação estiver desligada (mitigado por ser ambiente fechado de desenvolvimento com dados fictícios e pelo bloqueio de abertura pública sem religar a trava).
- **Sem recuperação de senha na Fase 1:** caso uma conta de teste perca a senha antes da Fase 2, não haverá fluxo de redefinição por e-mail no app.
- **Rigidez de migrations:** toda nova tabela filha exige replicar `user_id`, políticas RLS e `grant` para `authenticated`, exigindo atenção em revisões de migration.

---

## Perguntas em aberto

Nenhuma pergunta em aberto. Decisões registradas pela usuária em 14/12/2026:
1. Nos testes da Fase 1 poderão ser usados e-mails reais, mantendo a confirmação de e-mail desligada (com a trava obrigatória de religá-la antes da abertura ao público).
2. O cadastro incluirá um **`username` único**, além de e-mail e senha.
3. A senha terá mínimo de **6 caracteres**, sem regras complexas.
