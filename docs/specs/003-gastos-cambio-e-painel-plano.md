# Plano de implementação — Spec 003: Gastos, câmbio e painel

- **Spec relacionada:** [003-gastos-cambio-e-painel.md](./003-gastos-cambio-e-painel.md) (aprovada em 18/12/2026, versão 0.4)
- **Regras aplicáveis:** [01](../../.agents/rules/01-ciclo-sdd.md), [02](../../.agents/rules/02-banco.md), [03](../../.agents/rules/03-segredos-e-acesso.md), [04](../../.agents/rules/04-apis-externas.md), [05](../../.agents/rules/05-interface-e-graficos.md), [06](../../.agents/rules/06-historico.md), [07](../../.agents/rules/07-git.md)
- **Documentação consultada:**
  - Next 16.5.1 (`node_modules/next/dist/docs/`): `use cache`, `cacheLife` (inclusive o uso condicional numa mesma função), `revalidatePath` e Server Actions com `useActionState`;
  - Frankfurter v2: https://frankfurter.dev e `https://api.frankfurter.dev/v2/openapi.json` (versão 2.1.1), conferidos em 18/12/2026.
- **Decisões técnicas adotadas:** 6 a 10 da spec, conforme a recomendação. Na revisão deste plano, a usuária pode recusar qualquer uma.

---

## 1. Arquivos a criar ou alterar

### Banco de dados
- **Criar `supabase/migrations/<timestamp>_gastos_cotacao_e_viagem_exemplo.sql`** (decisão 6):
  - `alter table public.viagens add column exemplo boolean not null default false;`
  - `alter table public.gastos add column data_cotacao date;` (nulo em gasto em BRL ou com cotação manual).
  - `alter table public.gastos add constraint gastos_descricao_ate_80 check (char_length(descricao) <= 80);`
  - Nenhuma tabela, policy ou grant novo: a RLS de `viagens` e `gastos` (spec 001) já cobre colunas novas.
- **Alterar `docs/modelo-dados.md`**: registrar a migration e as colunas.

### Regras puras (sem rede, conferidas por script em `.tmp/`)
- **Alterar `lib/dinheiro.ts`**:
  - `lerValor("25.000,00")`, o mesmo formato de `lerReais`, para qualquer moeda;
  - `lerCotacao("0,0046")`, até 8 casas, maior que zero;
  - `converterParaReais(valor, taxa)`, arredondado a 2 casas com cálculo em centavos, para evitar erro de vírgula flutuante;
  - `formatarCotacao(moeda, taxa)` → "1 ARS = R$ 0,0046", sempre com 4 casas (RN-10A).
- **Criar `lib/gastos/categorias.ts`**: as 5 categorias com o nome na tela (RN-01) e a ordem fixa usada nos gráficos.
- **Criar `lib/gastos/validacao.ts`** (servidor): valida data, categoria, descrição, valor e moeda.
  - A data vai até hoje no fuso do destino (RN-07).
  - Moedas aceitas: BRL, a moeda da viagem e, na edição, a moeda que o gasto já tinha (RN-06, RN-06A).
  - Mensagens exatas da spec.
- **Criar `lib/gastos/cotacao.ts`**: decide o que fazer com a cotação ao salvar (RN-08, RN-09 e RN-13):
  - gasto em BRL: taxa 1, sem API;
  - criação, ou mudança de data ou de moeda: busca a cotação;
  - só o valor mudou: reaproveita a taxa guardada;
  - só descrição ou categoria mudaram: nada muda no câmbio.
- **Criar `lib/painel/calculos.ts`**: recebe a viagem, os planejados e os gastos e devolve:
  - os cartões (orçamento, total, restante, se passou);
  - a soma dos planejados e o aviso da RN-03;
  - os alertas por categoria, só onde o planejado é maior que zero (RN-04, RN-18);
  - as linhas do gráfico planejado x real (as 5 categorias, com zero onde não houver valor);
  - o acumulado por dia com gasto, em ordem de data.
- **Criar `lib/exemplo/viagem-exemplo.ts`**: o modelo fixo da viagem de exemplo (RN-22, pergunta 4: a). Tem nome "Viagem de exemplo: Buenos Aires", Buenos Aires com coordenadas e fuso, ARS, orçamento total, os 5 planejados e 10 gastos fictícios.
  - Cada gasto tem um deslocamento de dias em relação a hoje: alguns antes do início (hospedagem e passagem em BRL) e os outros entre hoje − 3 e hoje, em ARS e BRL.
  - Comida fica acima do planejado, para mostrar o alerta.
  - A função `montarViagemExemplo(hoje, serieCambio)` transforma o modelo em linhas prontas para gravar. Ela usa, para cada data, a cotação mais recente da série até aquele dia (o mesmo critério da RN-10) e guarda a data dessa cotação.

### API externa (regra 04; decisão 7)
- **Criar `lib/apis/frankfurter.ts`** (`server-only`, timeout de 8 s com `buscarJson` de `lib/apis/http.ts`; lança erro em qualquer falha, para a falha não ficar no cache):
  - `buscarCotacaoNaData(moeda, data, hoje)`: `GET /v2/rate/{moeda}/BRL?date=AAAA-MM-DD` → `{ taxa, dataCotacao }`. Com `"use cache"`: `cacheLife("days")` para datas passadas e `cacheLife("hours")` quando a data é hoje, porque a cotação do dia ainda pode sair.
  - `buscarCotacaoDeHoje(moeda)`: `GET /v2/rate/{moeda}/BRL` → `{ taxa, dataCotacao }`, com `cacheLife("hours")`.
  - `buscarSerieCambio(moeda, de, ate)`: `GET /v2/rates?base={moeda}&quotes=BRL&from=…&to=…` → `[{ data, taxa }]`, só os itens com `quote` = `BRL`, com `cacheLife("days")`.
  - Confere que `rate` é um número maior que zero e que `date` é AAAA-MM-DD; se não for, conta como falha.
  - Para a API só vão códigos de moeda e datas (RN-28).

### Dados (servidor)
- **Alterar `lib/viagens/tipos.ts`** e **`lib/viagens/consultas.ts`**: incluir `exemplo` em `Viagem` e em `COLUNAS_VIAGEM`.
- **Criar `lib/gastos/tipos.ts`**: `Gasto`, `OrcamentoCategoria`, o estado do formulário de gasto (com `precisaCotacaoManual`) e o estado do formulário de orçamento.
- **Criar `lib/gastos/consultas.ts`** (`server-only`):
  - `listarGastos(viagemId)`: do mais recente para o mais antigo;
  - `buscarGasto(viagemId, gastoId)`: devolve null se o id for inválido, não existir ou for de outra conta (RN-15);
  - `listarOrcamentos(viagemId)`.
  - Todas filtram por `user_id` além da RLS, como na spec 002, e normalizam os `numeric` para número.
- **Criar `lib/gastos/actions.ts`** (`"use server"`, decisão 8):
  - **`salvarOrcamentoAction(viagemId, estado, formData)`:** grava em `orcamentos_categoria` com `upsert` (pela chave única viagem + categoria) os campos preenchidos e apaga a linha dos campos esvaziados (RN-04). Redireciona para a viagem.
  - **`criarGastoAction(viagemId, …)` e `editarGastoAction(viagemId, gastoId, …)`:**
    - conferem a sessão e a viagem, validam e decidem a cotação (`lib/gastos/cotacao.ts`);
    - se a Frankfurter falhar, devolvem `precisaCotacaoManual: true` com os valores digitados (RN-11);
    - com a cotação manual preenchida, gravam `cotacao_manual = true` e `data_cotacao = null`;
    - recusam se o valor em reais der menos de R$ 0,01 (RN-12).
  - **`apagarGastoAction(viagemId, gastoId)`.**
  - O navegador nunca envia `user_id`, taxa ou valor em reais, a não ser a cotação manual.
  - Todas chamam `revalidatePath` da viagem e da lista de gastos.
- **Criar `lib/exemplo/actions.ts`** (`"use server"`, decisão 9): `criarViagemExemploAction()`.
  1. Confere a sessão e calcula hoje no fuso de Buenos Aires.
  2. Busca **uma** série de câmbio, da data do gasto mais antigo até hoje. Se falhar, devolve o erro da RN-25 sem ter gravado nada.
  3. Grava a viagem (`exemplo = true`), depois os planejados e depois os gastos. Se a 2ª ou a 3ª gravação falhar, apaga a viagem (o cascade leva o resto) e devolve o erro da RN-25.
  4. Redireciona para a página da viagem.

### Rotas e páginas
- **Alterar `app/viagens/[id]/page.tsx`**: incluir o bloco Painel entre o cabeçalho e o clima (pergunta 14: a), num `<Suspense>` próprio, mostrar o selo "Exemplo" no cabeçalho e passar `cambio` aos créditos quando a moeda não for BRL.
- **Criar `app/viagens/[id]/orcamento/page.tsx`**: formulário dos 5 planejados.
- **Criar `app/viagens/[id]/gastos/page.tsx`**: lista de gastos (estados da spec, Telas item 4).
- **Criar `app/viagens/[id]/gastos/novo/page.tsx`** e **`app/viagens/[id]/gastos/[gastoId]/editar/page.tsx`**.
- Todas as páginas usam `await params`, leem a sessão dentro de `<Suspense>` e mostram "Viagem não encontrada" ou "Gasto não encontrado" sem chamar API (RN-15).

### Componentes
- **Criar `components/painel/bloco-painel.tsx`** (servidor):
  - lê os planejados e os gastos e aplica `lib/painel/calculos.ts`;
  - mostra os cartões, o aviso da RN-03, os alertas (ícone + texto), os dois gráficos de gastos e os links "Ver gastos" e "Editar orçamento por categoria";
  - tem os estados vazio e de erro da spec;
  - usa dois `<Suspense>` próprios, um para o cartão da cotação de hoje e outro para o gráfico de câmbio, para que uma falha da Frankfurter não derrube o painel (RN-26).
- **Criar `components/painel/cartao-cotacao.tsx`** (servidor): a cotação de hoje e a data dela, o aviso de cotação de referência (RN-10B) e o erro com "Tentar novamente".
- **Criar `components/painel/bloco-cambio.tsx`** (servidor): busca a série de hoje − 90 até hoje e entrega ao gráfico, com o texto "menor, maior e última cotação" e o estado de erro.
- **Criar os gráficos** (`"use client"`, Recharts; um eixo Y só; tooltip formatado; `ResponsiveContainer` com `initialDimension`, como na spec 002):
  - `components/painel/grafico-planejado-real.tsx`: barras agrupadas, azul (planejado) e laranja (real), com legenda;
  - `components/painel/grafico-acumulado.tsx`: linha laranja e `ReferenceLine` azul tracejada com o rótulo "Orçamento R$ …", sem legenda;
  - `components/painel/grafico-cambio.tsx`: linha de cor neutra, eixo e tooltip com 4 casas.
- **Criar `components/painel/tabela-painel.tsx`**: "Ver como tabela" (`<details>`) para cada gráfico.
- **Criar `components/painel/cores.ts`**: as cores do painel (decisão 10), conferidas com o validador de paleta antes de usar.
- **Criar `components/gastos/formulario-orcamento.tsx`** (cliente): os 5 campos, com a soma e o aviso da RN-03 enquanto a pessoa digita.
- **Criar `components/gastos/formulario-gasto.tsx`** (cliente):
  - campos da spec; o campo de moeda fica escondido quando só há BRL;
  - mostra o aviso de cotação de referência quando a moeda não é BRL;
  - mostra o campo de cotação manual com o aviso de "não é oficial" quando o servidor pedir.
- **Criar `components/gastos/lista-gastos.tsx`**: itens com o valor original, o valor em reais, a cotação com a data (ou o selo "cotação manual"), "Editar" e "Apagar".
- **Criar `components/gastos/apagar-gasto.tsx`** (cliente): `<dialog>` com "Apagar" e "Cancelar", no mesmo padrão de `apagar-viagem.tsx`.
- **Criar `components/gastos/gasto-nao-encontrado.tsx`**.
- **Alterar `components/viagens/lista-viagens.tsx`**: botão "Criar viagem de exemplo" no estado vazio (formulário com `useActionState`, "Criando viagem de exemplo..." e a mensagem da RN-25) e o selo "Exemplo" nos cartões.
- **Alterar `components/creditos-fontes.tsx`**: a linha "Câmbio: Frankfurter (frankfurter.dev)" (RN-27).

---

## 2. Pacotes a instalar
Nenhum. O Recharts e o `server-only` já foram instalados na spec 002.

---

## 3. Migrations
1. **`gastos_cotacao_e_viagem_exemplo`** (`npx.cmd supabase migration new gastos_cotacao_e_viagem_exemplo`): as três mudanças acima. Antes do `db push`, mostro o resumo em linguagem simples e espero "aprovo a migration".

---

## 4. Variáveis de ambiente
Nenhuma nova. A Frankfurter não usa chave (ADR 0002), e a URL base fica como constante em `lib/apis/frankfurter.ts`.

---

## 5. Comandos previstos (explicados e aprovados antes de rodar)
1. `npx.cmd supabase migration new gastos_cotacao_e_viagem_exemplo`: cria o arquivo da migration.
2. `npx.cmd --yes supabase db push --remote --dry-run` e depois `npx.cmd --yes supabase db push --remote --yes`: confere e aplica, só depois de "aprovo a migration".
3. `node scripts temporários em .tmp/`: conferem as regras puras e uma chamada real a cada endpoint da Frankfurter, só com códigos de moeda e datas.
4. `node <script do validador de paleta>`: confere as cores dos gráficos.
5. `npm.cmd run lint` e `npm.cmd run build`.
6. `npm.cmd run dev`: servidor local para os testes.

---

## 6. Riscos e mitigações

| Risco | Impacto | Mitigação |
| :--- | :--- | :--- |
| **Migration falhar pelo limite de 80 caracteres** | Se já existir algum gasto com descrição maior, o `check` não é criado. | Antes do push, conto pela API (com a sua sessão de teste) se há gastos; até hoje nenhum gasto foi lançado. Se houver algum longo, paro e pergunto. |
| **Cotação de hoje ainda não publicada** | Um gasto de hoje pode receber a cotação de ontem (a Frankfurter devolve a mais recente até 14 dias antes). | É o comportamento da RN-10: a tela mostra a data da cotação usada. O cache de 1 hora para a data de hoje deixa a cotação nova aparecer no mesmo dia. |
| **Valores em vírgula flutuante** | 25.000 × 0,0046 pode virar 114,99999. | `converterParaReais` calcula em centavos e arredonda uma vez. O teste em `.tmp/` confere casos de ARS, CLP e EUR. |
| **Viagem de exemplo gravada pela metade** | Sem transação no cliente do Supabase, uma falha entre gravações deixaria dados soltos. | O câmbio é buscado antes de gravar; se uma gravação falhar, a viagem é apagada e o cascade limpa o resto (decisão 9). O teste simula a falha. |
| **Exemplo criado com início no passado** | A validação da spec 002 recusa início no passado. | A ação do exemplo não passa pela validação do formulário: monta as datas no servidor (RN-22). Editar o exemplo continua obedecendo a regra "só vale se a data de início mudar" da spec 002. |
| **Frankfurter lenta ou fora do ar no painel** | O painel inteiro poderia esperar ou falhar. | O cartão da cotação e o gráfico de câmbio têm `<Suspense>` próprios e tratam o erro só no bloco deles (RN-26). Os totais vêm só do banco. |
| **Hora atual com `cacheComponents`** | O mesmo erro de pré-renderização visto na spec 002. | `await io()` antes de calcular hoje, e hoje sempre como argumento das funções com cache. |
| **Simulação de falha (CA-06, CA-16 e CA-18)** | É preciso simular a Frankfurter fora do ar. | Troco temporariamente a URL base em `lib/apis/frankfurter.ts`, você confere, e eu desfaço, como no CA-09 da spec 002. |
| **Cotações pequenas no eixo do gráfico** | Com 4 casas, o eixo do peso chileno pode repetir valores (ex.: 0,0057 em várias marcas). | Eixo com poucas marcas e domínio ajustado ao mínimo e máximo da série; a tabela mostra todos os valores. |
