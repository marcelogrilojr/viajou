# Plano de implementação — Spec 002: Destino e clima

- **Spec relacionada:** [002-destino-e-clima.md](./002-destino-e-clima.md) (aprovada em 18/12/2026, versão 0.3)
- **Regras aplicáveis:** [01](../../.agents/rules/01-ciclo-sdd.md), [02](../../.agents/rules/02-banco.md), [03](../../.agents/rules/03-segredos-e-acesso.md), [04](../../.agents/rules/04-apis-externas.md), [05](../../.agents/rules/05-interface-e-graficos.md), [06](../../.agents/rules/06-historico.md), [07](../../.agents/rules/07-git.md)
- **Documentação do Next 16.5.1 consultada** (em `node_modules/next/dist/docs/`): `use cache`, `cacheLife`, Route Handlers (com Cache Components), `page` (`params` é Promise) e o guia de autenticação com Cache Components.

---

## 1. Arquivos a criar ou alterar

### Banco de dados
- **Criar `supabase/migrations/<timestamp>_viagens_orcamento_total_e_regiao.sql`** (T1):
  - `alter table public.viagens add column orcamento_total_brl numeric(12,2) not null default 0 check (orcamento_total_brl >= 0);` e, na sequência, `alter column orcamento_total_brl drop default;`. O default temporário permite aplicar mesmo se já houver viagens de teste, e a coluna termina sem valor padrão: o app sempre envia o orçamento.
  - `alter table public.viagens add column destino_regiao text;` (nulo permitido).
  - Nenhuma policy ou grant novo: as policies e grants da spec 001 são por tabela e já cobrem colunas novas.
- **Alterar `docs/modelo-dados.md`**: registrar as duas colunas e a nova migration.

### Regras puras (sem acesso à rede, fáceis de conferir)
- **Criar `lib/datas.ts`**:
  - `hojeNoFuso(fuso)` devolve AAAA-MM-DD com `Intl.DateTimeFormat` no fuso do destino (T5);
  - `somarDias`, `diferencaEmDias`, `listarDias(inicio, fim)`;
  - `mesmoDiaAnoAnterior` (29/02 → 28/02, RN-15);
  - `formatarData` (dd/mm/aaaa);
  - `diaDaSemana` (pt-BR).
  - Tudo trabalha com texto AAAA-MM-DD, sem converter para o fuso do Brasil.
- **Criar `lib/moedas.ts`**: as 6 moedas aceitas e a tabela país → moeda da RN-06, incluindo os 20 países do euro.
- **Criar `lib/dinheiro.ts`**: `formatarReais` com `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })` e `lerReais("7.500,00")` → `7500.00` (RN-05).
- **Criar `lib/clima/regra.ts`**: `decidirFonteClima(viagem, hoje)` devolve `{ tipo: "previsao", inicio, fim }` ou `{ tipo: "historico", inicio, fim, previsaoAPartirDe }`, seguindo a RN-10 a RN-13 (limite hoje + 15, só histórico na fronteira, início da previsão limitado a hoje − 92 e a regra do 29/02).
- **Criar `lib/feriados/regra.ts`**:
  - `anosDoPeriodo(inicio, fim)`, que cobre a virada do ano (RN-17);
  - `feriadosNoPeriodo`;
  - `classificarEmenda(data)`: terça → "dá para emendar (segunda, dd/mm)"; quinta → "dá para emendar (sexta, dd/mm)"; segunda ou sexta → "feriado prolongado" (RN-19).

### APIs externas (regra 04: um módulo por API, só no servidor)
Cada módulo tem `import "server-only"` e uma função com `"use cache"` e `cacheLife`. O `fetch` usa `signal: AbortSignal.timeout(8000)` (T4), e a resposta é convertida num tipo enxuto. Em erro (HTTP diferente de 200, timeout ou JSON inesperado), a função **lança um erro**, então a falha não fica no cache.
- **Criar `lib/apis/open-meteo-geocoding.ts`**: `buscarCidades(nome)` chama `/v1/search?name=…&count=5&language=pt&format=json`, com `cacheLife("days")` (revalida em 1 dia). Se a resposta vier sem `results`, devolve uma lista vazia.
- **Criar `lib/apis/open-meteo-previsao.ts`**: `buscarPrevisao(lat, lon, fuso, inicio, fim)` pede `daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max`, com `cacheLife("hours")` (revalida em 1 hora).
- **Criar `lib/apis/open-meteo-historico.ts`**: `buscarHistorico(lat, lon, fuso, inicio, fim)` pede `daily=temperature_2m_max,temperature_2m_min,precipitation_sum`, com `cacheLife("days")`.
- **Criar `lib/apis/brasilapi-feriados.ts`**: `buscarFeriados(ano)` chama `/api/feriados/v1/{ano}`, com `cacheLife("days")`.
- "Hoje" nunca é calculado dentro de uma função com cache: ele entra como argumento, e por isso faz parte da chave do cache.

### Dados das viagens (servidor)
- **Criar `lib/viagens/consultas.ts`**:
  - `listarViagens()` separa "próximas" de "passadas" pelo `hojeNoFuso` de cada destino e aplica a ordenação da RN-08;
  - `buscarViagem(id)` devolve `null` se o id não for um UUID válido, não existir ou for de outra conta (RN-20, a RLS filtra).
  - Ambas usam `requireAuthenticatedUser()` da spec 001.
- **Criar `lib/viagens/validacao.ts`**: valida os campos do formulário no servidor (RN-01 a RN-06 e a regra de data da RN-04 na criação e na edição). Devolve mensagens em português.
- **Criar `lib/viagens/actions.ts`**: Server Actions `criarViagemAction`, `editarViagemAction` e `apagarViagemAction`.
  - Cada uma confere o usuário no servidor (regra 03) e valida.
  - O `user_id` nunca vem do formulário (RN-07).
  - Ao terminar, cada ação revalida as páginas e redireciona.
  - O destino escolhido chega em campos ocultos (cidade, região, país, código, latitude, longitude, fuso) e é validado de novo no servidor: coordenadas numéricas, código de país com 2 letras e fuso não vazio.

### Rotas e páginas
- **Criar `app/api/cidades/route.ts`** (T2): `GET ?q=`. Confere a sessão (responde 401 sem login), devolve uma lista vazia se `q` tiver menos de 2 caracteres e chama `buscarCidades`. Em falha, responde 502 com `{ erro: "..." }`. A resposta já inclui a moeda sugerida de cada cidade (`lib/moedas.ts`).
- **Alterar `app/page.tsx`**: buscar os campos novos e mostrar as duas seções (RN-08). O botão "Nova viagem" aparece quando há viagens.
- **Criar `app/viagens/nova/page.tsx`**: formulário de criação, dentro de `<Suspense>`, já que a página confere a sessão.
- **Criar `app/viagens/[id]/page.tsx`**: `await params`, `buscarViagem`, cabeçalho com "Editar" e "Apagar viagem", e dois `<Suspense>` separados, um para o clima e outro para os feriados (T7). Inclui os créditos (RN-23). Se a viagem não for encontrada, mostra "Viagem não encontrada" sem chamar nenhuma API.
- **Criar `app/viagens/[id]/editar/page.tsx`**: o mesmo formulário, preenchido.

### Componentes
- **Criar `components/viagens/formulario-viagem.tsx`** (cliente): usado na criação e na edição, com `useActionState`. Tem a moeda sugerida editável, a data mínima igual a hoje na criação e mostra os erros vindos do servidor.
- **Criar `components/viagens/busca-cidade.tsx`** (cliente): espera 400 ms sem digitar e só busca com 2 ou mais caracteres (RN-02). Cancela a busca anterior com `AbortController` e chama `/api/cidades`. Tem os estados "Digite pelo menos 2 letras", "Buscando cidades...", nenhum resultado, erro e resultados (cidade · região · país).
- **Alterar `components/viagens/lista-viagens.tsx`**: duas seções, cartão com link, região e orçamento em R$, e o estado vazio com o link ativo "Criar primeira viagem" (RN-09).
- **Criar `components/viagens/apagar-viagem.tsx`** (cliente): caixa de confirmação com "Apagar" e "Cancelar" (`<dialog>` nativo), "Apagando..." e mensagem de erro (RN-25).
- **Criar `components/clima/bloco-clima.tsx`** (servidor): aplica `decidirFonteClima`, chama a API certa e mostra o aviso da RN-14, os dois gráficos e a tabela. Em erro, mostra a mensagem e o botão "Tentar novamente" (reaproveita `components/ui/tentar-novamente.tsx`).
- **Criar `components/clima/grafico-temperatura.tsx`** e **`components/clima/grafico-chuva.tsx`** (`"use client"`, Recharts):
  - temperatura: linha com máxima em vermelho e mínima em ciano, com legenda;
  - chuva: barras sem legenda, em % (eixo de 0 a 100) ou mm conforme o tipo, com título próprio;
  - nunca dois eixos Y; tooltip com °C, % ou mm.
- **Criar `components/clima/tabela-clima.tsx`**: tabela "Ver como tabela" (`<details>`), com "sem dado" para valores nulos.
- **Criar `components/feriados/bloco-feriados.tsx`** (servidor): renderizado só se o país for `BR`. Busca os anos do período e lista data, dia da semana, nome e a marcação de emenda, com o aviso "Só feriados nacionais...".
- **Criar `components/creditos-fontes.tsx`**: os créditos da RN-23.

---

## 2. Pacotes a instalar
- **`recharts`** (versão 3.11.3 no npm; aceita React 19). O npm 11 instala junto a dependência `react-is`, que o Recharts pede.
- **`server-only`**: garante que os módulos de `lib/apis/` nunca sejam incluídos no código do navegador (regra 04).

---

## 3. Migrations
1. **`viagens_orcamento_total_e_regiao`** (`npx.cmd supabase migration new viagens_orcamento_total_e_regiao`): adiciona `orcamento_total_brl` e `destino_regiao` a `public.viagens` (detalhes acima). Antes do `db push`, mostro o resumo em linguagem simples e espero "aprovo a migration".

---

## 4. Variáveis de ambiente
Nenhuma nova. As APIs não usam chave (ADR 0002), e as URLs ficam como constantes nos módulos de `lib/apis/`.

---

## 5. Comandos previstos (explicados e aprovados antes de rodar)
1. `npm.cmd install recharts server-only`: instala os pacotes.
2. `npx.cmd supabase login`: abre o navegador para você autorizar o CLI neste notebook (o login é por máquina).
3. `npx.cmd supabase migration new viagens_orcamento_total_e_regiao`: cria o arquivo da migration.
4. `npx.cmd supabase db push`: aplica a migration, só depois de "aprovo a migration". Se o CLI pedir a senha do banco, você a digita no terminal.
5. `npm.cmd run build`: valida o build.
6. `npm.cmd run dev`: servidor local para os testes.

---

## 6. Riscos e mitigações

| Risco | Impacto | Mitigação |
| :--- | :--- | :--- |
| **Hora atual com `cacheComponents`** | Usar `new Date()` fora de uma parte dinâmica pode dar erro de build. Dentro de `"use cache"`, a hora ficaria congelada. | Calcular "hoje" só depois de ler a sessão, dentro do `<Suspense>`, e passá-lo como argumento para as funções com cache. |
| **Falha guardada no cache** | Um erro da API ficaria salvo por 1 hora ou 1 dia. | As funções com cache lançam erro em vez de devolver um objeto de erro. A tela trata a falha fora do cache. |
| **Recharts no servidor** | O Recharts dá erro ("window is not defined") se renderizar no servidor. | Os gráficos ficam em componentes `"use client"` e recebem só os dados já prontos. |
| **Proxy em `/api/cidades`** | O proxy da spec 001 redireciona quem está sem login para `/login`, e a busca receberia HTML em vez de JSON. | O componente trata uma resposta que não seja JSON como "sessão expirada" e manda para o login. O Route Handler também confere a sessão e responde 401. |
| **Coordenadas e fuso forjados no formulário** | Os campos ocultos do destino podem ser alterados no navegador. | O servidor valida os tipos e faixas (latitude de −90 a 90, longitude de −180 a 180, fuso aceito pelo `Intl`). Esses dados só afetam a própria viagem da usuária, por causa da RLS. |
| **Simulação de falha (CA-09)** | É preciso simular a API de clima fora do ar sem estragar o código. | Durante o teste, troco temporariamente o endereço da previsão por um inválido, só no seu computador, você confere, e eu desfaço. Os dois passos ficam registrados no histórico. |
| **Login do CLI do Supabase neste notebook** | O `db push` falha sem login. | Rodar `npx.cmd supabase login` antes, com a sua autorização no navegador. |
| **CA-18 e CA-19 precisam de datas no passado** | O app não deixa criar viagens no passado. | Antes desses testes, entrego o SQL de dados (sem mudar a estrutura) para ajustar as datas de uma viagem sua pelo SQL Editor. |
