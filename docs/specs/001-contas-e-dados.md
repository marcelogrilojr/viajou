# Spec 001 — Contas, acesso privado e modelo de dados da Fase 1

- **Número:** 001
- **Título:** Contas, acesso privado e modelo de dados da Fase 1
- **Status:** aprovada (14/12/2026)
- **Versão:** 0.2
- **Data:** 14/12/2026
- **Documentos relacionados:**
  - [briefing.md](../briefing.md)
  - [visao.md](../visao.md)
  - [0001-stack.md](../adr/0001-stack.md)
  - [0002-apis-externas.md](../adr/0002-apis-externas.md)
  - [0003-login-e-dados-por-usuario.md](../adr/0003-login-e-dados-por-usuario.md)
  - [02-banco.md](../../.agents/rules/02-banco.md)
  - [03-segredos-e-acesso.md](../../.agents/rules/03-segredos-e-acesso.md)

---

## Objetivo

Permitir que cada pessoa interessada no Viajou! (universitários de 18 a 25 anos planejando viagens em grupo) crie sua própria conta com e-mail, senha e `username` único, faça login e saída com segurança, e tenha acesso exclusivo às páginas privadas do aplicativo. Além disso, definir toda a estrutura do banco de dados da Fase 1 (perfis, viagens, orçamentos por categoria e gastos) com isolamento estrito para que cada usuária veja, crie, altere e apague apenas os próprios registros.

---

## Histórias de usuário

- **Como** viajante do grupo, **quero** criar uma conta com meu e-mail, senha e `username` único, **para** guardar minhas viagens e meus gastos de forma separada das minhas amigas.
- **Como** usuária cadastrada, **quero** entrar com meu e-mail e senha e sair quando terminar, **para** acessar minhas viagens no celular com segurança.
- **Como** usuária logada, **quero** ter garantia de que só eu vejo, crio, edito e apago minhas viagens, orçamentos e gastos, **para** manter minha privacidade financeira.
- **Como** visitante não autenticada, **quero** ser redirecionada para o login ao tentar abrir qualquer página privada, **para** que nenhum dado pessoal ou rota restrita fique exposto.

---

## Regras de negócio

- **RN-01 (Cadastro com e-mail, senha e `username` único e definitivo):** Para criar uma conta, a usuária informa e-mail válido, senha com no mínimo **6 caracteres** (sem regras complexas, conforme ADR 0003) e um `username` obrigatório, único e **definitivo** (não pode ser alterado após o cadastro). Não é permitido concluir cadastro se o e-mail já estiver em uso ou se o `username` já pertencer a outra conta.
- **RN-02 (Confirmação de e-mail desligada na Fase 1):** Durante o desenvolvimento e os testes da Fase 1, o cadastro ativa a conta imediatamente sem exigir confirmação por e-mail (ADR 0003). A trava deverá ser religada antes de abrir ao público.
- **RN-03 (Login e saída):** A usuária entra utilizando **e-mail e senha** via Supabase Auth, mantendo a sessão em cookies HTTP (`@supabase/ssr`). Ao clicar em "Sair", a sessão é encerrada no servidor/cookies e o navegador é redirecionado para a tela de login.
- **RN-04 (Proteção de rotas privadas em dupla camada):** Páginas privadas só podem ser acessadas por usuárias autenticadas. A proteção ocorre no `proxy.ts` (redirecionando visitantes não logadas para o login) **e** é conferida novamente no servidor dentro de cada página privada, Server Action e Route Handler. Usuárias já logadas que acessarem login ou cadastro são redirecionadas para a área privada inicial.
- **RN-05 (Isolamento estrito por usuária):** Todo registro de perfil, viagem, orçamento planejado por categoria e gasto pertence exclusivamente à usuária autenticada que o criou (`user_id = auth.uid()`). Uma usuária **nunca** pode visualizar, criar para outra conta, alterar ou apagar registros pertencentes a outro `user_id`.
- **RN-06 (Identidade sempre definida pelo servidor/banco):** O campo `user_id` jamais é aceito a partir de formulários, parâmetros de URL ou corpo de requisição enviado pelo navegador; ele é preenchido automaticamente pelo banco (`default auth.uid()`) para o usuário autenticado na sessão.
- **RN-07 (Estrutura fixa, moedas e conversão bidirecional na Fase 1):** Cada viagem possui um nome personalizado digitado pela usuária além da cidade de destino e aceita no máximo um orçamento planejado para cada uma das **5 categorias fixas** (`hospedagem`, `transporte`, `comida`, `passeios`, `compras`), com valor em reais maior ou igual a `0,00`. As moedas aceitas para destino na Fase 1 são exclusivamente `BRL`, `ARS`, `CLP`, `UYU`, `USD` e `EUR`. Ao lançar um gasto numa viagem, a usuária escolhe apenas entre `BRL` e a **moeda local do destino** (`moeda_destino`), sempre com conversão de uma para a outra (registrando `valor_original`, `taxa_cambio_para_brl` e `valor_brl` no lançamento).
- **RN-08 (Validade de datas e valores):** Em uma viagem, a data de término (`data_fim`) deve ser igual ou posterior à data de início (`data_inicio`). Em um gasto, o valor original, a taxa de câmbio e o valor convertido em reais devem ser estritamente maiores que `0`.
- **RN-09 (Sem limites artificiais de quantidade na Fase 1):** Não há limite máximo de viagens ou de lançamentos de gastos por usuária na Fase 1 (conforme decisão registrada na visão).
- **RN-10 (Exclusão em cascata):** Apagar uma viagem remove automaticamente todos os seus orçamentos por categoria e todos os seus gastos. Apagar a conta em `auth.users` remove em cascata o perfil, as viagens, os orçamentos e os gastos daquela usuária.

---

## Dados

### Tabelas, campos e tipos (schema `public`)

Todas as tabelas seguem a Regra 02 (nomes em português, `snake_case`, sem acentos, `id uuid default gen_random_uuid()`, dinheiro em `numeric(12,2)`, câmbio em `numeric(18,8)`, datas em `date`, momentos em `timestamptz`).

#### 1. `perfis`
Armazena os dados públicos/de identificação do perfil vinculados à conta de autenticação.

| Campo | Tipo | Restrições / Padrão | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `primary key default gen_random_uuid()` | Identificador do perfil |
| `user_id` | `uuid` | `not null unique references auth.users(id) on delete cascade default auth.uid()` | Dona da conta |
| `username` | `text` | `not null unique` | Nome de usuário único e definitivo (não alterável após cadastro) |
| `criado_em` | `timestamptz` | `not null default now()` | Data e hora da criação |
| `atualizado_em` | `timestamptz` | `not null default now()` | Última atualização |

#### 2. `viagens`
Armazena as viagens planejadas pela usuária.

| Campo | Tipo | Restrições / Padrão | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `primary key default gen_random_uuid()` | Identificador da viagem |
| `user_id` | `uuid` | `not null references auth.users(id) on delete cascade default auth.uid()` | Dona da viagem |
| `nome` | `text` | `not null` | Nome personalizado da viagem informado pela usuária (além da cidade) |
| `destino_cidade` | `text` | `not null` | Cidade do destino |
| `destino_pais` | `text` | `not null` | País do destino |
| `destino_codigo_pais` | `char(2)` | `not null` | Código ISO do país (ex.: `AR`, `BR`) |
| `latitude` | `numeric(9,6)` | `not null` | Latitude do destino |
| `longitude` | `numeric(9,6)` | `not null` | Longitude do destino |
| `fuso_horario` | `text` | `not null` | Fuso IANA do destino (ex.: `America/Argentina/Buenos_Aires`) |
| `moeda_destino` | `text` | `not null check (moeda_destino in ('BRL','ARS','CLP','UYU','USD','EUR'))` | Moeda principal do destino |
| `data_inicio` | `date` | `not null` | Data de início da viagem |
| `data_fim` | `date` | `not null check (data_fim >= data_inicio)` | Data de término da viagem |
| `criado_em` | `timestamptz` | `not null default now()` | Data e hora da criação |
| `atualizado_em` | `timestamptz` | `not null default now()` | Última atualização |

#### 3. `orcamentos_categoria`
Armazena o valor planejado em reais (`BRL`) para cada categoria fixa de uma viagem.

| Campo | Tipo | Restrições / Padrão | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `primary key default gen_random_uuid()` | Identificador do orçamento |
| `user_id` | `uuid` | `not null references auth.users(id) on delete cascade default auth.uid()` | Dona do registro |
| `viagem_id` | `uuid` | `not null references public.viagens(id) on delete cascade` | Viagem associada |
| `categoria` | `text` | `not null check (categoria in ('hospedagem','transporte','comida','passeios','compras'))` | Categoria fixa |
| `valor_planejado_brl` | `numeric(12,2)` | `not null check (valor_planejado_brl >= 0)` | Valor planejado em reais |
| `criado_em` | `timestamptz` | `not null default now()` | Data e hora da criação |
| `atualizado_em` | `timestamptz` | `not null default now()` | Última atualização |
| *(única composta)* | — | `unique (viagem_id, categoria)` | Uma linha por categoria em cada viagem |

#### 4. `gastos`
Armazena os gastos reais lançados em uma viagem, na moeda original e convertidos para reais (`BRL`).

| Campo | Tipo | Restrições / Padrão | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `primary key default gen_random_uuid()` | Identificador do gasto |
| `user_id` | `uuid` | `not null references auth.users(id) on delete cascade default auth.uid()` | Dona do registro |
| `viagem_id` | `uuid` | `not null references public.viagens(id) on delete cascade` | Viagem associada |
| `categoria` | `text` | `not null check (categoria in ('hospedagem','transporte','comida','passeios','compras'))` | Categoria do gasto |
| `descricao` | `text` | `not null` | Descrição curta do gasto |
| `data_gasto` | `date` | `not null` | Data em que o gasto ocorreu |
| `moeda_original` | `text` | `not null check (moeda_original in ('BRL','ARS','CLP','UYU','USD','EUR'))` | Moeda em que foi pago (`BRL` ou `moeda_destino` da viagem) |
| `valor_original` | `numeric(12,2)` | `not null check (valor_original > 0)` | Valor na moeda original |
| `taxa_cambio_para_brl` | `numeric(18,8)` | `not null check (taxa_cambio_para_brl > 0)` | Fator de conversão para 1 unidade em BRL |
| `valor_brl` | `numeric(12,2)` | `not null check (valor_brl > 0)` | Valor convertido em reais no lançamento |
| `cotacao_manual` | `boolean` | `not null default false` | Indica se a taxa foi informada manualmente |
| `criado_em` | `timestamptz` | `not null default now()` | Data e hora da criação |
| `atualizado_em` | `timestamptz` | `not null default now()` | Última atualização |

---

### Relacionamentos e cardinalidade

- `auth.users` **1 : 1** `public.perfis` — cada usuária autenticada possui um único perfil com `username` único (`user_id` único).
- `auth.users` **1 : 0..N** `public.viagens` — uma usuária pode cadastrar zero ou várias viagens; cada viagem pertence a exatamente uma usuária.
- `public.viagens` **1 : 0..5** `public.orcamentos_categoria` — cada viagem pode ter de zero até cinco orçamentos planejados (no máximo um por categoria fixa); cada orçamento pertence a exatamente uma viagem.
- `public.viagens` **1 : 0..N** `public.gastos` — cada viagem pode ter zero ou vários gastos; cada gasto pertence a exatamente uma viagem.

---

### Regras de acesso (em linguagem simples)

1. **Visitantes sem login (`anon`):** não têm nenhuma permissão de leitura, criação, alteração ou exclusão em `perfis`, `viagens`, `orcamentos_categoria` nem `gastos`. Só podem acessar as telas públicas de login e cadastro.
2. **Usuárias logadas (`authenticated`):** só têm acesso às tabelas pela própria sessão autenticada, com **Row Level Security (RLS)** ativada em todas as quatro tabelas:
   - **Ver (`select`):** só enxergam linhas em que o dono (`user_id`) é a própria usuária logada.
   - **Criar (`insert`):** só podem inserir linhas em que o dono (`user_id`) seja a própria usuária logada — e, nas tabelas filhas (`orcamentos_categoria` e `gastos`), a viagem informada (`viagem_id`) também precisa pertencer à própria usuária logada.
   - **Alterar (`update`):** só podem alterar linhas em que o dono (`user_id`) seja a própria usuária logada, sem poder transferir o `user_id` para outra pessoa nem mover orçamento/gasto para viagem de outra pessoa.
   - **Apagar (`delete`):** só podem apagar linhas em que o dono (`user_id`) seja a própria usuária logada.
3. **Proibição de `service_role`:** o aplicativo nunca usa a chave administrativa (`service_role`) para contornar essas regras.

---

## APIs externas

Nenhuma API externa do ADR 0002 (Open-Meteo, Frankfurter ou BrasilAPI) é consumida diretamente nesta spec. Toda comunicação ocorre exclusivamente com o **Supabase Auth** e o **PostgreSQL do Supabase** via `@supabase/ssr` e `@supabase/supabase-js` usando `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

---

## Telas e estados

Todas as telas são responsivas (celular primeiro, a partir de 360 px de largura), com botões de no mínimo 44 px de altura e textos em português do Brasil (Regra 05).

### 1. Tela de Cadastro (`/cadastro`)
- **Carregando:** ao enviar o formulário, o botão fica desabilitado com indicador de carregamento ("Criando conta..."), evitando envio duplicado.
- **Vazio (inicial):** formulário limpo com campos para `username`, `e-mail`, `senha` (mínimo 6 caracteres) e link para quem já tem conta ir para o login.
- **Erro:** exibe mensagem amigável e legível no próprio formulário para e-mail inválido, senha menor que 6 caracteres, e-mail já cadastrado, `username` já em uso ou falha de conexão com o Supabase.
- **Sucesso:** conta criada, perfil salvo com `username`, sessão autenticada em cookies e redirecionamento automático para a área privada inicial.

### 2. Tela de Login (`/login`)
- **Carregando:** durante a autenticação, o botão de entrar fica desabilitado com feedback visual ("Entrando...").
- **Vazio (inicial):** formulário com campos de `e-mail` e `senha` e link para criar conta (`/cadastro`).
- **Erro:** mensagem clara quando e-mail ou senha estiverem incorretos (sem revelar detalhes internos) ou quando houver falha de rede/serviço.
- **Sucesso:** sessão salva em cookies e redirecionamento automático para a área privada inicial.

### 3. Área privada inicial (`/`) — Lista de viagens
- **Carregando:** exibe indicador/esqueleto de carregamento enquanto o servidor confere a sessão e carrega o perfil e a lista de viagens da usuária.
- **Vazio:** quando a usuária ainda não tem viagens cadastradas, mostra o `username` logado, o botão de "Sair" e uma visualização convidativa com ação destacada para **criar a primeira viagem**.
- **Erro:** se houver erro ao buscar os dados no banco, exibe mensagem amigável com opção de tentar novamente, mantendo o botão de "Sair" disponível.
- **Sucesso:** exibe o cabeçalho com o `username` da conta logada, o botão de "Sair" e a lista com apenas as viagens pertencentes à própria conta.

*(Observação: qualquer tentativa de acessar rota privada sem sessão válida redireciona imediatamente para `/login` antes de exibir conteúdo privado.)*

---

## Critérios de aceite

- **CA-01 (Bloqueio de rota privada sem login — ligado a RN-03, RN-04):**
  - **Dado** um navegador sem usuário logado (sessão limpa/anônima),
  - **Quando** a pessoa tentar abrir diretamente a URL da área privada,
  - **Então** o `proxy.ts` e o servidor bloqueiam o acesso e redirecionam para `/login` sem exibir nenhum dado privado.

- **CA-02 (Cadastro com duas contas diferentes e unicidade de `username` — ligado a RN-01, RN-02):**
  - **Dado** que o sistema está sem sessão ativa,
  - **Quando** eu cadastrar a **Conta A** (ex.: `julia@teste.com`, senha de 6+ caracteres, `username` `julia`) e depois sair e tentar cadastrar a **Conta B** usando o mesmo `username` `julia` com outro e-mail (`amiga@teste.com`),
  - **Então** a Conta A entra direto sem precisar confirmar e-mail, e o cadastro da Conta B é recusado com mensagem clara de `username` já em uso; ao trocar para um `username` inédito (ex.: `amiga`), a Conta B é criada e entra normalmente.

- **CA-03 (Login, persistência de sessão e saída — ligado a RN-03, RN-04):**
  - **Dado** a **Conta A** cadastrada,
  - **Quando** eu fizer login com e-mail e senha da Conta A, recarregar a página e depois clicar em "Sair",
  - **Então** a sessão permanece ativa após recarregar exibindo o `username` da Conta A, e após clicar em "Sair" a usuária volta para `/login` e não consegue voltar para a página privada usando o botão voltar do navegador sem fazer login novamente.

- **CA-04 (Isolamento de leitura entre duas contas — ligado a RN-05):**
  - **Dado** que existem registros nas tabelas `perfis`, `viagens`, `orcamentos_categoria` e `gastos` pertencentes à **Conta A**,
  - **Quando** eu estiver logado com a **Conta B** (no aplicativo ou consultando a API do Supabase usando a sessão autenticada da Conta B),
  - **Então** nenhum perfil, viagem, orçamento ou gasto da Conta A aparece para a Conta B; a Conta B vê apenas os próprios registros (ou lista vazia se não tiver nenhum).

- **CA-05 (Isolamento de criação em viagem alheia — ligado a RN-05, RN-06):**
  - **Dado** que existe uma viagem cujo `id` pertence à **Conta A**,
  - **Quando** a **Conta B** (autenticada) tentar criar um registro em `orcamentos_categoria` ou `gastos` apontando para o `viagem_id` da Conta A, ou tentar enviar um `user_id` forjado da Conta A,
  - **Então** o banco de dados recusa a operação por violação das políticas de acesso (RLS) e nenhum registro é gravado.

- **CA-06 (Isolamento de alteração e exclusão entre duas contas — ligado a RN-05, RN-10):**
  - **Dado** um registro de perfil, viagem, orçamento ou gasto pertencente à **Conta A**,
  - **Quando** a **Conta B** tentar atualizar ou apagar esse registro pelo `id`, e em seguida eu entrar novamente com a **Conta A** e apagar a viagem da própria Conta A,
  - **Então** todas as tentativas da Conta B falham sem alterar nem remover nada da Conta A; já a exclusão feita pela própria Conta A funciona e remove em cascata os orçamentos e gastos ligados àquela viagem.

- **CA-07 (Validação de regras de banco — ligado a RN-07, RN-08):**
  - **Dado** a **Conta A** logada,
  - **Quando** houver tentativa de gravar categoria fora das 5 fixas, moeda fora das 6 permitidas, `data_fim` anterior a `data_inicio`, valor de orçamento negativo ou valor de gasto menor ou igual a zero,
  - **Então** o banco rejeita o registro pelas restrições (`check`) sem persistir dados inválidos.

### Resultado dos testes (18/12/2026)

| Critério | Como foi testado | Resultado |
| :--- | :--- | :--- |
| CA-01 | Requisição a `/` sem sessão no servidor local | ✅ 307 para `/login` |
| CA-02 | Navegador, testado pela usuária | ✅ |
| CA-03 | Navegador, testado pela usuária | ✅ |
| CA-04 | Script com duas contas descartáveis via API do Supabase (publishable key) | ✅ |
| CA-05 | Mesmo script | ✅ |
| CA-06 | Mesmo script (incluindo exclusão em cascata pela dona) | ✅ |
| CA-07 | Mesmo script (5 `check` testados) | ✅ |

---

## Fora do escopo

- Tabelas e funcionalidades da **Fase 2**: roteiros, itens da lista de mala, compartilhamento de roteiro entre amigas, recuperação de senha por e-mail e aviso de privacidade/exclusão de conta (LGPD).
- Telas completas de busca de cidades, previsão/histórico do clima, conversão de câmbio em tela, feriados nacionais e formulários/gráficos de CRUD de viagens, orçamentos e gastos (serão objeto das próximas specs).
- Alteração de senha ou login por redes sociais / Magic Link.

---

## Perguntas em aberto

Nenhuma pergunta em aberto. Decisões registradas pela usuária em 14/12/2026:
1. `username` é definitivo (não alterável após o cadastro) e único.
2. Viagens permitem um nome personalizado além da cidade de destino.
3. Gastos aceitam apenas `BRL` e a moeda local do destino, com conversão sempre de uma para a outra.
4. A tela inicial privada (`/`) exibe a lista de viagens, com visualização para criar a primeira viagem quando vazia.
5. Aprovada a proteção cruzada nas políticas RLS de `orcamentos_categoria` e `gastos` garantindo que `viagem_id` pertence ao `auth.uid()` *(observação da Regra 02: na etapa de implementação, toda tabela e policy será versionada via migration do Supabase CLI, sem depender de configuração manual no painel)*.
6. Aprovada a gravação do registro em `perfis` na ação de cadastro do servidor.
7. Aprovado o cache dos dados geográficos e fuso horário direto na tabela `viagens`.
8. Aprovada a persistência de `valor_original`, `taxa_cambio_para_brl` e `valor_brl` no lançamento do gasto.
