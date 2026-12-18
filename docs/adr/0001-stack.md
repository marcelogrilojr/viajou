# ADR 0001 — Stack da aplicação (Next.js, Supabase e Recharts)

**Status:** Aprovado em 14/12/2026  
**Data:** 14/12/2026  
**Documentos relacionados:** [briefing.md](../briefing.md), [visao.md](../visao.md)

---

## Contexto

O Viajou! é um web app responsivo, com uso principal no celular (a partir de 360 px), que precisa combinar:
- cadastro e autenticação individual por usuário com isolamento estrito dos dados financeiros;
- persistência de viagens, orçamentos e gastos por usuário;
- consumo seguro no servidor de cinco APIs públicas externas (clima, geocodificação, câmbio e feriados) com cache e timeout;
- exibição de gráficos interativos para leitura rápida de clima e orçamento;
- operação integral em planos gratuitos na Fase 1 (MVP).

O projeto base já foi inicializado com **Next.js 16.5.1** (App Router e Turbopack), **React 19.3.1**, **TypeScript 5** e **Tailwind CSS 4**.

---

## Decisão

Adotar a seguinte stack principal na Fase 1:

1. **Next.js (App Router, versão 16.x)** como framework full-stack:
   - Permite renderizar páginas e executar chamadas às APIs externas exclusivamente no servidor (Server Components e Route Handlers em `lib/apis/`), aplicando cache e timeout de 8 segundos sem expor lógica nem sobrecarregar o navegador do celular.
   - Suporta proteção de rotas privadas via `proxy.ts` (padrão do Next 16) e validação de sessão no servidor em cada página e ação.
   - Unifica frontend e backend leve em um único projeto e repositório, reduzindo complexidade operacional no MVP.

2. **Supabase (PostgreSQL + Auth + RLS)** como backend de dados e autenticação:
   - Oferece banco PostgreSQL relacional completo com **Row Level Security (RLS)** nativa, garantindo isolamento por `user_id` diretamente no banco.
   - Fornece **Supabase Auth** (e-mail e senha) integrável ao Next.js via `@supabase/ssr` com sessão armazenada em cookies e sem necessidade de usar `service_role`.
   - Permite controle versionado de estrutura por migrations via Supabase CLI (`npx supabase migration new` / `npx supabase db push`).
   - Possui plano gratuito suficiente para desenvolvimento e validação do MVP.

3. **Recharts** como biblioteca de gráficos:
   - É declarativa e nativa para React, facilitando gráficos de linha (séries de tempo/clima) e barras (comparação de categorias de orçamento) com tooltips formatados em `R$`, `°C` e `%`.
   - Roda em Client Components (`"use client"`), mantendo o restante da página e os dados buscados no servidor.
   - Permite padronização visual simples (ex.: planejado sempre azul, real sempre laranja) e fácil combinação com tabelas/textos acessíveis abaixo ou ao lado do gráfico.

4. **Interface e hospedagem:**
   - Componentes de interface próprios criados diretamente com **Tailwind CSS** (sem bibliotecas adicionais de UI no MVP).
   - Publicação remota na **Fase 2** definida para **Vercel, via GitHub**.

*(Observação: pacotes adicionais como `@supabase/ssr`, `@supabase/supabase-js` e `recharts` só serão instalados após aprovação das specs correspondentes.)*

---

## Alternativas consideradas

- **Para o Next.js:**
  - *SPA puro com React + Vite + API separada (Express/Fastify):* exigiria manter dois serviços/projetos separados e ainda precisaria de um servidor intermediário para fazer cache e respeitar os limites das APIs externas sem chamadas diretas do navegador.
- **Para o Supabase:**
  - *Firebase (Firestore + Auth):* modelo NoSQL dificulta agregações relacionais de orçamento por categoria/moeda e regras declarativas SQL com precisão numérica (`numeric(12,2)` e `numeric(18,8)`).
  - *PostgreSQL próprio + autenticação manual (ex.: Auth.js):* aumentaria o esforço de configuração, segurança de sessão e manutenção de infraestrutura desde o início.
- **Para o Recharts:**
  - *Chart.js / Apache ECharts:* bibliotecas imperativas com integração menos idiomática em React e maior peso ou configuração manual para responsividade simples.
  - *SVGs feitos manualmente:* evitaria dependência externa, mas aumentaria muito o custo para manter tooltips, escalas, responsividade em 360 px e acessibilidade.

---

## Consequências

### Positivas
- Arquitetura enxuta em um único projeto Next.js com backend gerenciado no Supabase.
- Isolamento de dados garantido em camadas (proxy, servidor e RLS no Postgres).
- Precisão financeira e cambial garantida por tipos nativos do PostgreSQL (`numeric`).
- Menor esforço para construir gráficos legíveis no celular com Recharts.

### Negativas e riscos
- **Separação Server vs. Client Components:** Recharts exige execução no navegador (Client Components), exigindo atenção para não vazar chamadas de API externa para o cliente e para manter compatibilidade com React 19.
- **Limites do plano gratuito do Supabase:** projetos gratuitos podem ser pausados após período de inatividade e têm cotas de banco/requisições que precisam ser monitoradas antes de escalar.
- **Dependência de ecossistema:** acoplamento às convenções do Next.js 16 e do SDK `@supabase/ssr`.

---

## Perguntas em aberto

Nenhuma pergunta em aberto. Decisões registradas pela usuária em 14/12/2026:
1. Componentes próprios com Tailwind CSS no MVP (sem biblioteca externa de UI).
2. Hospedagem remota na Fase 2 será na Vercel, via GitHub.
