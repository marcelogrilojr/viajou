# ADR 0001 — Stack da aplicação (Next.js, Supabase, Recharts e LangChain)

**Versão:** 2 (inclui a LangChain)  
**Status:** v1 aprovada em 14/12/2026 · **v2 aprovada em 18/12/2026**  
**Data:** 14/12/2026 (v1) · 18/12/2026 (v2)  
**Documentos relacionados:** [briefing.md](../briefing.md), [briefing-02.md](../briefing-02.md), [visao.md](../visao.md), regra 08 (`.agents/rules/08-ia.md`)

**Histórico de versões**
- v1 (14/12/2026): Next.js, Supabase, Recharts, Tailwind e Vercel.
- v2 (18/12/2026, aprovada): acrescenta a LangChain (JavaScript) como única camada de acesso à IA (decisão 5). As decisões 1 a 4 não mudam.

---

## Contexto

O Viajou! é um web app responsivo, com uso principal no celular (a partir de 360 px), que precisa combinar:
- cadastro e autenticação individual por usuário com isolamento estrito dos dados financeiros;
- persistência de viagens, orçamentos e gastos por usuário;
- consumo seguro no servidor de cinco APIs públicas externas (clima, geocodificação, câmbio e feriados) com cache e timeout;
- exibição de gráficos interativos para leitura rápida de clima e orçamento;
- operação integral em planos gratuitos na Fase 1 (MVP);
- (Fase 2) geração de roteiro e lista de mala por inteligência artificial, com provedor gratuito (Google Gemini ou Groq), sem enviar dados pessoais e medindo cada chamada ([briefing-02.md](../briefing-02.md)).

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

5. **LangChain (JavaScript)** como camada de acesso à IA (nova na v2):
   - **O que é, em linguagem simples:** uma biblioteca que fala com os modelos de IA por nós. Cada empresa (Google, Groq) tem uma API com formato próprio; a LangChain oferece um jeito único de enviar a pergunta e receber a resposta, e cada provedor entra como um "adaptador" pequeno. Trocar de Google para Groq vira trocar o adaptador e algumas variáveis, sem reescrever o app.
   - **Por que foi escolhida:**
     - *Integrações prontas* para Google Gemini e para Groq, que são as duas opções do briefing da fase 2.
     - *Saída estruturada com zod:* pedimos à IA uma resposta no formato exato da spec (dias, atividades, itens da mala) e ela chega já validada; resposta fora do formato é rejeitada em vez de quebrar a tela.
     - *Contagem de tokens:* a mensagem devolvida traz quantos tokens entraram e saíram, que é o que precisamos para registrar o uso e estimar custo (briefing-02 e regra 08).
   - **Como entra no projeto (regra 08):** um único módulo em `lib/ia/` monta o modelo a partir de `IA_PROVEDOR`, `IA_MODELO` e `IA_API_KEY`; o resto do app só usa esse módulo. Chamadas só no servidor.
   - **Pacotes, conforme a documentação atual (docs.langchain.com, versão JavaScript, consultada em 18/12/2026):**
     - Gemini (Google AI Studio): **`@langchain/google`**, classe `ChatGoogle` (em Node.js, importada de `@langchain/google/node`). A página informa que ele é o pacote recomendado para novas integrações com Gemini e substitui os antigos `@langchain/google-genai` e `@langchain/google-vertexai`; por isso **não** usaremos o `@langchain/google-genai`.
     - Groq: **`@langchain/groq`**, classe `ChatGroq`.
     - Núcleo, exigido por ambos nos exemplos de instalação: **`@langchain/core`**. A validação usa **`zod`**.
   - **Chave:** as integrações leem por padrão `GOOGLE_API_KEY` e `GROQ_API_KEY`; o nosso módulo passa a chave de `IA_API_KEY` explicitamente, para o app ter uma variável só, independente do provedor.

*(Observação: pacotes adicionais como `@supabase/ssr`, `@supabase/supabase-js` e `recharts` só serão instalados após aprovação das specs correspondentes. O mesmo vale para `@langchain/core`, `@langchain/google`, `@langchain/groq` e `zod`: nada é instalado antes da aprovação desta versão e da spec de IA.)*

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
- **Para a LangChain:**
  - *Chamar a API de cada provedor direto (SDK do Google e do Groq ou `fetch`):* menos uma dependência, mas cada provedor tem formato de pedido, de resposta, de erro e de contagem de tokens diferentes. Trocar de provedor, que o briefing prevê, exigiria reescrever essa parte, e validar a resposta e registrar o uso teriam de ser feitos duas vezes. Descartada.
  - *Outra biblioteca (por exemplo, o AI SDK da Vercel):* resolve o mesmo problema e também tem integrações com vários provedores. Não foi escolhida porque a regra 08 e o briefing já definem a LangChain e não há necessidade que a outra atenda e a LangChain não. Pode ser reavaliada em nova versão deste ADR. *(Não comparei os recursos das duas em detalhe nesta versão.)*

---

## Consequências

### Positivas
- Arquitetura enxuta em um único projeto Next.js com backend gerenciado no Supabase.
- Isolamento de dados garantido em camadas (proxy, servidor e RLS no Postgres).
- Precisão financeira e cambial garantida por tipos nativos do PostgreSQL (`numeric`).
- Menor esforço para construir gráficos legíveis no celular com Recharts.
- Provedor de IA trocável por variáveis de ambiente, com resposta validada e uso medido de forma igual nos dois provedores.

### Negativas e riscos
- **Mais uma dependência, que muda rápido (LangChain):** nomes de pacotes e classes mudam entre versões, e já mudou para o Gemini (`@langchain/google-genai` foi substituído por `@langchain/google`). Mitigação: conferir a documentação atual antes de instalar ou escrever código (regra 08), fixar as versões no `package.json` e manter tudo em `lib/ia/`, para uma atualização mexer em um lugar só.
- **Diferenças entre provedores a confirmar:** na documentação lida, a página do Gemini mostra `withStructuredOutput` com zod e `usage_metadata` (`input_tokens`, `output_tokens`); a página do Groq não mostra `withStructuredOutput` (cita só o modo JSON) e mostra a contagem em `response_metadata.tokenUsage`. A opção `includeRaw` (resposta original junto da validada, exigida pela regra 08 para não perder a contagem de tokens) aparece na documentação geral, mas as chaves exatas do resultado e o funcionamento nos dois provedores **não foram confirmados**. Isso deve ser verificado, com um teste real e curto, antes da spec de IA ser aprovada; se o Groq não suportar bem, o ADR 0004 e esta decisão precisam ser revistos.
- **Modelos mudam:** a página do Gemini avisa uma descontinuação do `gemini-2.5-flash` a partir de 01/12/2026 (não verifiquei). O modelo é decidido no ADR 0004, com o ID tirado da documentação do provedor.
- **Peso e segurança:** a biblioteca só roda no servidor (nunca no navegador), e a chave nunca usa `NEXT_PUBLIC_`.
- **Separação Server vs. Client Components:** Recharts exige execução no navegador (Client Components), exigindo atenção para não vazar chamadas de API externa para o cliente e para manter compatibilidade com React 19.
- **Limites do plano gratuito do Supabase:** projetos gratuitos podem ser pausados após período de inatividade e têm cotas de banco/requisições que precisam ser monitoradas antes de escalar.
- **Dependência de ecossistema:** acoplamento às convenções do Next.js 16 e do SDK `@supabase/ssr`.

---

## Perguntas em aberto

Nenhuma pergunta em aberto. Decisões registradas pela usuária em 14/12/2026:
1. Componentes próprios com Tailwind CSS no MVP (sem biblioteca externa de UI).
2. Hospedagem remota na Fase 2 será na Vercel, via GitHub.
