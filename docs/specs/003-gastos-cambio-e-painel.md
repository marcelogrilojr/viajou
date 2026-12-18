# Spec 003 — Gastos, câmbio e painel

- **Número:** 003
- **Título:** Gastos, câmbio e painel (orçamento por categoria, gastos convertidos para reais, painel com gráficos e viagem de exemplo)
- **Status:** aprovada (18/12/2026; versão 0.5 aprovada no mesmo dia)
- **Versão:** 0.5 (RN-10 e CA-05 corrigidos depois de chamadas reais à Frankfurter, durante a implementação)
- **Data:** 18/12/2026
- **Documentos relacionados:**
  - [briefing.md](../briefing.md)
  - [visao.md](../visao.md)
  - [0001-stack.md](../adr/0001-stack.md)
  - [0002-apis-externas.md](../adr/0002-apis-externas.md)
  - [0003-login-e-dados-por-usuario.md](../adr/0003-login-e-dados-por-usuario.md)
  - [001-contas-e-dados.md](./001-contas-e-dados.md)
  - [002-destino-e-clima.md](./002-destino-e-clima.md)
  - [modelo-dados.md](../modelo-dados.md)
  - Regras [02-banco.md](../../.agents/rules/02-banco.md), [04-apis-externas.md](../../.agents/rules/04-apis-externas.md) e [05-interface-e-graficos.md](../../.agents/rules/05-interface-e-graficos.md)

---

## Objetivo

Responder à pergunta "o dinheiro vai dar?". A usuária separa o orçamento da viagem por categoria e lança cada gasto em reais ou na moeda do destino. O app converte o valor para reais com a cotação do dia do gasto e mostra num painel quanto já foi, quanto sobra e onde ela passou do planejado.
Quem usa: universitários que viajam em grupo com orçamento fechado (persona Júlia), antes e durante a viagem, no celular.

---

## Histórias de usuário

- Como viajante, quero dividir o orçamento total da viagem entre hospedagem, transporte, comida, passeios e compras, para saber quanto posso gastar em cada coisa.
- Como viajante, quero ser avisada quando a soma das categorias passar do orçamento total, para corrigir o plano antes de viajar.
- Como viajante, quero lançar um gasto em pesos (ou na moeda do destino) e ver na hora quanto ele deu em reais, para não fazer conta de cabeça.
- Como viajante, quero editar ou apagar um gasto lançado errado, para o painel continuar certo.
- Como viajante, quero ver num painel o orçamento, o total gasto, o que sobra e a cotação de hoje, para decidir se posso gastar mais.
- Como viajante, quero comparar planejado e real por categoria num gráfico, porque "número solto eu não leio" (briefing).
- Como viajante, quero ser avisada quando uma categoria passar do planejado (briefing).
- Como viajante, quero ver como a moeda do destino se comportou nos últimos 90 dias, para decidir quando trocar dinheiro.
- Como pessoa que acabou de criar a conta, quero criar uma viagem de exemplo com um clique, para ver como o painel funciona antes de lançar os meus dados.

---

## Regras de negócio

### Orçamento por categoria
- **RN-01:** As categorias são as 5 fixas da spec 001: Hospedagem, Transporte, Comida, Passeios e Compras (no banco: `hospedagem`, `transporte`, `comida`, `passeios`, `compras`). Não há categoria livre.
- **RN-02:** Cada categoria recebe um valor planejado em reais, de R$ 0,00 a R$ 9.999.999.999,99 (limite de `numeric(12,2)`), digitado no formato brasileiro (ex.: 1.500,00). O orçamento total continua sendo o campo `orcamento_total_brl` da spec 002.
- **RN-03:** Se a soma das 5 categorias for maior que o orçamento total, a tela do orçamento e o painel mostram o aviso: "A soma das categorias (R$ X) passa do orçamento total (R$ Y) em R$ Z." O aviso **não impede** salvar.
- **RN-04:** Categoria não preenchida conta como R$ 0,00 planejado no gráfico e na soma. Categoria com planejado de R$ 0,00 (ou não preenchida) nunca gera alerta, mesmo com gastos (decisão da usuária, pergunta 3: c).

### Gastos
- **RN-05:** Um gasto tem data, categoria (uma das 5 da RN-01), descrição (1 a 80 caracteres), valor (maior que zero, no formato brasileiro) e moeda.
- **RN-06:** A moeda do gasto só pode ser BRL ou a moeda da viagem (`moeda_destino`). Se a viagem for em BRL, o gasto é sempre em BRL e o campo de moeda nem aparece. O servidor recusa qualquer outra moeda, com "Escolha a moeda do gasto."
- **RN-06A:** Se a moeda da viagem for trocada na edição (spec 002, RN-24), os gastos já lançados na moeda antiga ficam como estão: moeda, taxa, data da cotação e valor em reais guardados não mudam. Os gastos novos só aceitam BRL ou a moeda nova (decisão da usuária, pergunta 12: a). Ao editar um desses gastos antigos, a moeda antiga continua aceita só para ele: dá para mudar descrição, categoria, data e valor sem trocar a moeda; se a data mudar, a cotação é buscada de novo na moeda antiga (RN-13). Também dá para trocá-la por BRL ou pela moeda nova (decisão da usuária, pergunta 15: a).
- **RN-07:** O gasto pode ter qualquer data até hoje, inclusive meses antes da viagem (ex.: hospedagem paga antes) e depois do fim dela (decisão da usuária, pergunta 1: a). A data nunca pode ser depois de hoje, porque não existe cotação de data futura; "hoje" é contado no fuso do destino, como na spec 002. Mensagem: "A data do gasto não pode ser depois de hoje."
- **RN-08:** Gasto em BRL: taxa 1, valor em reais igual ao valor digitado, sem chamar a API.
- **RN-09:** Gasto em moeda estrangeira: no momento de salvar, o servidor busca na Frankfurter a cotação de 1 unidade da moeda em reais **na data do gasto**. Guarda a taxa usada (`taxa_cambio_para_brl`), o valor em reais (`valor_brl` = valor × taxa, arredondado a 2 casas) e a data da cotação que a API devolveu. Depois de salvos, esses valores não mudam sozinhos (por exemplo, se a cotação daquele dia for revisada na API).
- **RN-10:** Vale a cotação que a Frankfurter devolve para a data do gasto. A Frankfurter v2 calcula cotações também em sábados e domingos (combinando vários bancos centrais). Quando não há cotação na data exata, ela usa a mais recente de até 14 dias antes. A tela sempre mostra a data da cotação usada: "Cotação de 13/12/2026: 1 ARS = R$ 0,0035". *(v0.5: antes dizia que fim de semana sempre usava o dia útil anterior; em chamada real, 13/12/2026, um domingo, voltou com cotação do próprio dia.)*
- **RN-10A:** Toda cotação aparece por 1 unidade da moeda, com 4 casas decimais, em todas as moedas e em todos os lugares (cartão, lista, formulário, tooltip, tabela e eixo do gráfico de câmbio): "1 ARS = R$ 0,0046", "1 EUR = R$ 6,1234" (decisão da usuária, pergunta 11: a). Valores em reais (gastos, totais, orçamento) continuam com 2 casas.
- **RN-10B:** O painel (junto ao cartão "Cotação de hoje") e o formulário de gasto mostram: "Cotação de referência. O valor cobrado no cartão pode ser diferente (IOF e tarifas)." (decisão da usuária, pergunta 13: a). Em viagem com moeda BRL, o aviso não aparece no painel; no formulário, só aparece quando a moeda escolhida não é BRL.
- **RN-11:** Se a Frankfurter falhar ou demorar mais de 8 s ao salvar um gasto em moeda estrangeira, o gasto não é salvo. O formulário mantém o que foi digitado e mostra: "Não foi possível buscar a cotação agora. Tente de novo ou informe a cotação manualmente." Aparece então o campo "Cotação (R$ por 1 [moeda])", com o aviso "Esta cotação foi digitada por você e não é oficial." Gasto salvo assim fica com `cotacao_manual = true` e aparece com o selo "cotação manual" na lista (decisão do ADR 0002).
- **RN-12:** Se o valor em reais arredondado der menos de R$ 0,01, o gasto não é salvo e aparece: "Este valor dá menos de R$ 0,01. Confira o valor digitado."
- **RN-13:** Editar um gasto permite trocar todos os campos. A cotação só é buscada de novo se mudar a data ou a moeda. Se mudar só o valor, o valor em reais é recalculado com a taxa já guardada; se mudar só descrição ou categoria, nada de câmbio muda (decisão da usuária, pergunta 2: a). Um gasto com cotação manual que mude de data ou moeda passa pela RN-09 de novo.
- **RN-14:** Apagar um gasto pede confirmação numa caixa com "Apagar" e "Cancelar", como na spec 002 (RN-26).
- **RN-15:** Gastos são só da dona da conta (RLS da spec 001). Abrir, editar ou apagar um gasto de outra conta (ou de uma viagem de outra conta) mostra "Gasto não encontrado", sem nenhum dado.

### Painel da viagem
- **RN-16:** O painel mostra 4 cartões:
  1. **Orçamento:** o `orcamento_total_brl`.
  2. **Total gasto:** a soma de `valor_brl` de todos os gastos da viagem.
  3. **Restante:** orçamento − total gasto. Quando o resultado é negativo, o cartão fica em destaque de alerta, com ícone e o texto "Passou R$ X do orçamento".
  4. **Cotação de hoje:** "1 [moeda] = R$ [taxa]", com a data da cotação. Não aparece em viagem com moeda BRL.
- **RN-17:** Todos os valores do painel aparecem em reais (`Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })`). Os totais são calculados no servidor, a partir dos valores em reais guardados.
- **RN-18:** **Alerta de categoria:** quando o total gasto numa categoria passa do valor planejado para ela, o painel mostra, acima dos gráficos, um alerta por categoria com ícone e texto: "Comida passou R$ 120,00 do planejado (R$ 820,00 de R$ 700,00)." O alerta nunca depende só da cor. Só vale para categorias com planejado maior que R$ 0,00 (RN-04).
- **RN-19:** Os três gráficos (seção "Gráficos" abaixo) seguem a regra 05: um eixo Y só, valores em R$, tooltip formatado, título que diz o que mostra e os mesmos valores numa tabela "Ver como tabela".
- **RN-20:** O câmbio dos últimos 90 dias vai de hoje − 90 dias até hoje, com a moeda da viagem em reais. Não aparece em viagem com moeda BRL.

### Viagem de exemplo
- **RN-21:** Quando a lista "Minhas viagens" mostra o estado vazio, aparece, além de "Criar primeira viagem", o botão "Criar viagem de exemplo". O botão aparece sempre que a conta não tiver nenhuma viagem: se a pessoa apagar todas, ele volta (decisão da usuária, pergunta 5: a).
- **RN-22:** O botão cria, só para a conta logada, uma viagem marcada como exemplo, com:
  - orçamento total e orçamento planejado nas 5 categorias;
  - de 8 a 12 gastos fictícios em reais e na moeda do destino, convertidos pela RN-09, com pelo menos uma categoria acima do planejado (para o alerta da RN-18 aparecer);
  - destino Buenos Aires (Argentina, ARS, fuso `America/Argentina/Buenos_Aires`), **em andamento**: início em hoje − 3 dias e fim em hoje + 3 dias, contados no fuso do destino (decisão da usuária, pergunta 4: a);
  - gastos nos dias da viagem que já passaram (do início até hoje) e alguns pagos antes da viagem (ex.: hospedagem e passagem), sempre com data até hoje (RN-07).
  A data de início no passado só é possível porque é o app que cria o exemplo; no formulário, a regra da spec 002 (RN-04) continua valendo para a pessoa.
- **RN-23:** A viagem de exemplo aparece na lista e na página com o selo "Exemplo". Ela funciona como qualquer outra: dá para editar, lançar gastos e apagar (com a confirmação da spec 002).
- **RN-24:** Os dados de exemplo são criados pelo app para a conta logada, nunca por seed no banco (regra 02). Nenhum dado pessoal vai para a Frankfurter.
- **RN-25:** Se a criação do exemplo falhar no meio (por exemplo, a Frankfurter fora do ar), nada fica salvo pela metade. A lista mostra "Não foi possível criar a viagem de exemplo agora. Tente novamente em instantes."

### Acesso, falhas e créditos
- **RN-26:** Cada bloco do painel que depende da Frankfurter (cartão "Cotação de hoje" e gráfico de câmbio) falha sozinho: mostra a mensagem amigável do bloco com "Tentar novamente", e os outros cartões, os gráficos de gastos, o clima e os feriados continuam funcionando.
- **RN-27:** As telas que usam câmbio creditam a fonte: "Câmbio: Frankfurter (frankfurter.dev)". Os créditos da spec 002 continuam valendo.
- **RN-28:** Para a Frankfurter só vão códigos de moeda e datas (regra 04). Nunca vão valores de gastos, descrições, nomes ou e-mails.

---

## Dados

As tabelas `orcamentos_categoria` e `gastos` já existem, com RLS (spec 001, [modelo-dados.md](../modelo-dados.md)). A spec usa os campos já existentes:
- **`orcamentos_categoria`:** `viagem_id`, `categoria`, `valor_planejado_brl numeric(12,2)` e `unique (viagem_id, categoria)`.
- **`gastos`:** `viagem_id`, `categoria`, `descricao text`, `data_gasto date`, `moeda_original text`, `valor_original numeric(12,2)`, `taxa_cambio_para_brl numeric(18,8)`, `valor_brl numeric(12,2)` e `cotacao_manual boolean`.

### Mudança proposta (nova migration, regra 02; ver decisão técnica 6)

| Tabela | Coluna | Tipo | Para quê |
|---|---|---|---|
| `viagens` | `exemplo` | `boolean not null default false` | Marcar a viagem de exemplo (RN-22, RN-23) |
| `gastos` | `data_cotacao` | `date` (nulo) | Data da cotação usada (RN-10). Nulo em gasto em BRL ou com cotação manual |
| `gastos` | limite de `descricao` | `check (char_length(descricao) <= 80)` | RN-05 |

Nenhuma tabela nova. A RLS, as policies e os grants existentes continuam como estão.

### O que não é guardado
- A cotação de hoje e a série de 90 dias: ficam só no cache do servidor (regra 04).

---

## APIs externas

### Frankfurter v2 (ADR 0002, item 4)
Documentação conferida em 18/12/2026: https://frankfurter.dev e o OpenAPI em `https://api.frankfurter.dev/v2/openapi.json` (versão 2.1.1). Não precisa de chave.

**1. Cotação de uma data (ao salvar um gasto, RN-09)**
- `GET https://api.frankfurter.dev/v2/rate/{base}/{quote}?date=AAAA-MM-DD`, com `base` = moeda do gasto (ARS, CLP, UYU, USD ou EUR) e `quote` = `BRL`.
- Resposta: um objeto `{ "date", "base", "quote", "rate" }`. São usados:
  - `rate`: quantos reais vale 1 unidade da moeda;
  - `date`: a data da cotação, que pode ser anterior à pedida (até 14 dias, RN-10).
- Cache de 1 dia (série histórica: a cotação de uma data passada não muda no dia a dia).

**2. Cotação de hoje (cartão do painel, RN-16)**
- `GET https://api.frankfurter.dev/v2/rate/{moeda}/BRL`, sem `date`: devolve a cotação mais recente. A "última cotação" da API vira à meia-noite UTC.
- Mesmos campos `rate` e `date`. Cache de 1 hora (regra 04: câmbio do dia).

**3. Câmbio dos últimos 90 dias (gráfico, RN-20)**
- `GET https://api.frankfurter.dev/v2/rates?base={moeda}&quotes=BRL&from=AAAA-MM-DD&to=AAAA-MM-DD`.
- Resposta: uma lista de objetos `{ "date", "base", "quote", "rate" }`, um por dia com dado. Dias sem cotação nova não vêm na lista. O app usa só os itens com `quote` = `BRL`.
- Cache de 1 dia (série histórica).

**Limites e cuidados**
- Sem cota publicada, mas com proteção contra abuso. Em excesso, a API responde `503` com `Retry-After`.
- O app faz no máximo 1 chamada por gasto salvo, 1 para o cartão e 1 para o gráfico, sempre com cache. Nada de chamadas em loop: a viagem de exemplo usa 1 chamada de série (endpoint 3) para todas as datas dos gastos.
- Erros documentados: 400, 404, 422 e 503. Qualquer erro, resposta sem `rate` ou demora acima de 8 s conta como falha.

**O que a tela mostra se falhar ou demorar**
- **Ao salvar um gasto:** a mensagem e o campo de cotação manual da RN-11.
- **Cartão "Cotação de hoje":** "Não foi possível carregar a cotação agora." + "Tentar novamente".
- **Gráfico de câmbio:** "Não foi possível carregar o câmbio dos últimos 90 dias agora." + "Tentar novamente".
- **Viagem de exemplo:** a mensagem da RN-25.

---

## Telas e estados

As telas novas ficam dentro da viagem.

### 1. Minhas viagens (`/`): alteração
- **Vazio:** "Criar primeira viagem" + "Criar viagem de exemplo" (RN-21).
- **Criando exemplo:** o botão fica desativado com "Criando viagem de exemplo...".
- **Erro:** a mensagem da RN-25 abaixo do botão.
- **Sucesso:** abre a página da viagem de exemplo. Na lista, o cartão dela tem o selo "Exemplo".

### 2. Página da viagem (`/viagens/[id]`): novo bloco "Painel"
Ordem: cabeçalho (spec 002) → **Painel** → Clima → Feriados → créditos (decisão da usuária, pergunta 14: a).
- **Carregando:** esqueleto dos cartões e dos gráficos.
- **Vazio (sem gastos):** os cartões aparecem (Total gasto R$ 0,00) e, no lugar dos gráficos de gastos, aparece "Nenhum gasto lançado ainda." com o botão "Lançar primeiro gasto". Se houver orçamento planejado, o gráfico planejado x real aparece só com as barras azuis. O gráfico de câmbio aparece normalmente.
- **Erro:** se a leitura dos gastos no banco falhar, o painel mostra "Não foi possível carregar os gastos agora." + "Tentar novamente". Falhas da Frankfurter seguem a RN-26.
- **Sucesso:**
  - cartões (RN-16);
  - aviso de soma do planejado (RN-03), se houver;
  - alertas de categoria (RN-18);
  - os três gráficos;
  - links "Ver gastos" e "Editar orçamento por categoria".

### 3. Orçamento por categoria (`/viagens/[id]/orcamento`)
- **Carregando:** esqueleto do formulário.
- **Vazio:** os 5 campos sem valor, com a dica "Divida os R$ [total] da viagem entre as categorias."
- **Erro:** mensagem por campo (ex.: "Informe um valor em reais (ex.: 1.500,00).") ou geral ("Não foi possível salvar agora. Tente novamente.").
- **Sucesso:** volta para a página da viagem. Mostra a soma das categorias e o aviso da RN-03 enquanto a pessoa digita.

### 4. Gastos (`/viagens/[id]/gastos`)
- **Carregando:** esqueleto da lista.
- **Vazio:** "Nenhum gasto lançado ainda." + "Lançar gasto".
- **Erro:** "Não foi possível carregar os gastos agora." + "Tentar novamente".
- **Sucesso:** lista do gasto mais recente para o mais antigo. Cada item mostra:
  - data, categoria e descrição;
  - valor original (ex.: "ARS 25.000,00");
  - valor em reais e a cotação com a data dela (ou o selo "cotação manual");
  - "Editar" e "Apagar" (com confirmação, RN-14).

### 5. Lançar e editar gasto (`/viagens/[id]/gastos/novo` e `/viagens/[id]/gastos/[gastoId]/editar`)
- **Campos:** data, categoria, descrição, valor e moeda (BRL ou a moeda da viagem; escondido se a viagem for em BRL).
- **Enviando:** botão "Salvando..." desativado.
- **Erro de validação:** mensagens por campo:
  - "Informe a data do gasto.";
  - "A data do gasto não pode ser depois de hoje.";
  - "Escolha a categoria.";
  - "Informe a descrição.";
  - "A descrição pode ter até 80 caracteres.";
  - "Informe um valor maior que zero (ex.: 25.000,00).";
  - mensagem da RN-12.
- **Erro da Frankfurter:** RN-11 (cotação manual).
- **Sucesso:** volta para a lista de gastos, com o valor em reais calculado.
- **Gasto não encontrado ou de outra conta:** "Gasto não encontrado" + link para a viagem (RN-15).

### Gráficos (Recharts, componentes de cliente, regra 05)

| Gráfico | Pergunta que responde | Forma | Detalhes |
|---|---|---|---|
| **Planejado x real por categoria (R$)** | "Em quais categorias eu estou gastando mais (ou menos) do que planejei?" | Barras agrupadas, uma dupla por categoria | Azul = planejado, laranja = real (regra 05); legenda (2 séries); eixo Y em R$; tooltip "Comida: planejado R$ 700,00 · real R$ 820,00" |
| **Gasto acumulado x orçamento (R$)** | "Em que ritmo o dinheiro está saindo, e quanto falta para chegar no limite?" | Linha laranja do total acumulado por dia com gasto, mais uma linha de referência horizontal no valor do orçamento total | Eixo X em datas dd/mm; um eixo Y em R$; a linha do orçamento tem rótulo escrito ("Orçamento R$ 7.500,00"), por isso não há legenda; tooltip "15/07: acumulado R$ 3.210,50" |
| **Câmbio dos últimos 90 dias: R$ por 1 [moeda]** | "A moeda do destino ficou mais cara ou mais barata em reais nos últimos 3 meses?" | Linha, uma série (cor neutra, que não é azul nem laranja, porque não é planejado nem real) | Eixo X em datas; eixo Y em R$; tooltip "10/12/2026: 1 ARS = R$ 0,0046"; texto abaixo com a menor, a maior e a última cotação do período |

Cada gráfico tem "Ver como tabela" com os mesmos números (RN-19). As cores finais passam pelo validador de paleta na implementação, como na spec 002.

---

## Critérios de aceite

- **CA-01 (Orçamento por categoria: RN-01, RN-02):**
  - **Dado** uma viagem com orçamento total de R$ 5.000,00,
  - **Quando** eu preencher Hospedagem 2.000,00, Transporte 1.000,00, Comida 1.000,00, Passeios 500,00 e Compras 500,00 e salvar,
  - **Então** os 5 valores ficam salvos e aparecem como barras azuis no gráfico planejado x real.
- **CA-02 (Soma passa do total: RN-03):**
  - **Dado** a mesma viagem,
  - **Quando** eu trocar Compras para 1.000,00,
  - **Então** aparece "A soma das categorias (R$ 5.500,00) passa do orçamento total (R$ 5.000,00) em R$ 500,00.", e mesmo assim consigo salvar.
- **CA-03 (Gasto em reais: RN-05, RN-08):**
  - **Dado** uma viagem a Buenos Aires (ARS),
  - **Quando** eu lançar "Passagem de ônibus", Transporte, R$ 300,00, em BRL,
  - **Então** o gasto aparece com R$ 300,00, sem cotação, e nenhuma chamada à Frankfurter acontece.
- **CA-04 (Gasto em moeda do destino: RN-09):**
  - **Dado** a mesma viagem,
  - **Quando** eu lançar "Jantar", Comida, ARS 25.000,00, com a data de um dia útil passado,
  - **Então** o valor em reais é 25.000 × a taxa da Frankfurter daquela data, arredondado a 2 casas, e a lista mostra a cotação e a data dela.
- **CA-05 (Fim de semana: RN-10, alterado na v0.5):**
  - **Dado** um gasto em ARS com data num domingo,
  - **Quando** eu salvar,
  - **Então** a cotação usada é a que a Frankfurter devolve para aquela data (a do próprio domingo ou uma anterior), e a lista mostra a data dessa cotação ao lado do valor.
- **CA-06 (Cotação manual: RN-11):**
  - **Dado** que a Frankfurter está fora do ar (simulação temporária no meu computador),
  - **Quando** eu tentar salvar um gasto em ARS,
  - **Então** o gasto não é salvo, aparece a mensagem com o campo de cotação manual e o aviso de cotação não oficial; ao informar a cotação e salvar, o gasto fica com o selo "cotação manual".
- **CA-07 (Moeda não permitida: RN-06):**
  - **Dado** uma viagem a Buenos Aires,
  - **Quando** o formulário for enviado com a moeda USD (alterando o envio, fora da tela),
  - **Então** o servidor recusa com "Escolha a moeda do gasto."; numa viagem em BRL, o campo de moeda nem aparece.
- **CA-08 (Validação do gasto: RN-05, RN-07, RN-12):**
  - **Dado** o formulário de gasto,
  - **Quando** eu deixar a descrição vazia, informar valor 0, informar uma data depois de hoje ou um valor de ARS 0,01,
  - **Então** o gasto não é salvo, e aparece a mensagem de cada caso.
- **CA-09 (Editar gasto: RN-13):**
  - **Dado** o gasto "Jantar" do CA-04,
  - **Quando** eu trocar só a descrição para "Jantar em Palermo" e salvar; depois trocar o valor para ARS 30.000,00; depois trocar a data para outro dia útil,
  - **Então** na primeira edição a taxa e o valor em reais não mudam; na segunda, o valor em reais é 30.000 × a mesma taxa guardada; na terceira, a cotação é buscada de novo para a nova data.
- **CA-10 (Apagar gasto: RN-14):**
  - **Dado** um gasto,
  - **Quando** eu tocar em "Apagar" e cancelar, e depois tocar de novo e confirmar,
  - **Então** ao cancelar, nada muda; ao confirmar, o gasto some da lista, e os cartões e os gráficos do painel são recalculados.
- **CA-11 (Gasto de outra conta: RN-15):**
  - **Dado** o endereço de edição de um gasto da Conta A,
  - **Quando** eu abrir esse endereço logada com a Conta B,
  - **Então** vejo "Gasto não encontrado", sem nenhum dado.
- **CA-12 (Cartões do painel: RN-16, RN-17):**
  - **Dado** uma viagem com orçamento de R$ 5.000,00 e gastos que somam R$ 5.300,00,
  - **Quando** eu abrir a página da viagem,
  - **Então** os cartões mostram Orçamento R$ 5.000,00, Total gasto R$ 5.300,00, "Passou R$ 300,00 do orçamento" em destaque com ícone, e a cotação de hoje com a data dela.
- **CA-13 (Alerta de categoria: RN-18):**
  - **Dado** Comida com R$ 700,00 planejados e R$ 820,00 gastos,
  - **Quando** eu abrir a página da viagem,
  - **Então** aparece "Comida passou R$ 120,00 do planejado (R$ 820,00 de R$ 700,00).", com ícone; nenhuma categoria dentro do planejado tem alerta; e uma categoria sem planejado (R$ 0,00) com gastos também não tem alerta.
- **CA-14 (Gráficos: RN-19):**
  - **Dado** uma viagem com gastos em 3 dias diferentes,
  - **Quando** eu abrir o painel,
  - **Então**:
    - o gráfico planejado x real tem barras azuis e laranja, com legenda;
    - o acumulado tem 3 pontos crescentes e a linha do orçamento com rótulo;
    - todos têm um só eixo Y em R$, tooltip em R$ e "Ver como tabela" com os mesmos números.
- **CA-15 (Câmbio 90 dias: RN-20):**
  - **Dado** uma viagem em ARS,
  - **Quando** eu abrir o painel,
  - **Então** o gráfico mostra a linha de R$ por 1 ARS de hoje − 90 dias até hoje, com a menor, a maior e a última cotação em texto; numa viagem em BRL, nem o cartão de cotação nem o gráfico aparecem.
- **CA-16 (Falha isolada do câmbio: RN-26):**
  - **Dado** que a Frankfurter está fora do ar (simulação temporária),
  - **Quando** eu abrir a página de uma viagem em ARS com gastos,
  - **Então** o cartão de cotação e o gráfico de câmbio mostram as mensagens com "Tentar novamente", e os outros cartões, os gráficos de gastos, o clima e os feriados continuam funcionando.
- **CA-17 (Viagem de exemplo: RN-21 a RN-24, RN-07):**
  - **Dado** uma conta nova, sem viagens,
  - **Quando** eu tocar em "Criar viagem de exemplo",
  - **Então** abre uma viagem a Buenos Aires com o selo "Exemplo", de hoje − 3 a hoje + 3 dias, orçamento nas 5 categorias, de 8 a 12 gastos, pelo menos um alerta de categoria e os três gráficos preenchidos; ao apagá-la, ela some da lista.
- **CA-18 (Exemplo com falha: RN-25):**
  - **Dado** que a Frankfurter está fora do ar (simulação temporária),
  - **Quando** eu tocar em "Criar viagem de exemplo",
  - **Então** aparece a mensagem da RN-25, e nenhuma viagem nem gasto fica salvo.
- **CA-19 (Créditos e privacidade: RN-27, RN-28):**
  - **Dado** a página de uma viagem em ARS,
  - **Quando** eu olhar o rodapé e as chamadas feitas pelo servidor,
  - **Então** aparece "Câmbio: Frankfurter (frankfurter.dev)", e as chamadas levam só códigos de moeda e datas.
- **CA-20 (Gasto antes da viagem: RN-07):**
  - **Dado** uma viagem que começa daqui a 2 meses,
  - **Quando** eu lançar "Hostel", Hospedagem, com a data de hoje, e depois tentar lançar outro gasto com a data de amanhã,
  - **Então** o primeiro é salvo; o segundo é recusado com "A data do gasto não pode ser depois de hoje."
- **CA-21 (Troca de moeda da viagem: RN-06A):**
  - **Dado** uma viagem a Buenos Aires com um gasto em ARS,
  - **Quando** eu editar a viagem trocando o destino para Montevidéu (UYU) e abrir a lista de gastos e o formulário de novo gasto,
  - **Então** o gasto em ARS continua com a mesma moeda, taxa e valor em reais; o novo gasto só oferece BRL e UYU; e, ao editar a descrição do gasto em ARS, ele é salvo ainda em ARS, com a mesma taxa.
- **CA-22 (Formato da cotação e aviso: RN-10A, RN-10B):**
  - **Dado** uma viagem em ARS,
  - **Quando** eu abrir o painel e o formulário de gasto com a moeda ARS,
  - **Então** as cotações aparecem como "1 ARS = R$ 0,0046" (4 casas), e os dois mostram "Cotação de referência. O valor cobrado no cartão pode ser diferente (IOF e tarifas)."; numa viagem em BRL, o painel não mostra o aviso.


### Resultado dos testes (18/12/2026)

Testes feitos pelo agente no servidor local, com duas contas descartáveis e formulários enviados como um navegador sem JavaScript. Legenda: ✅ passou · 🔶 parte do servidor ok, falta conferir no navegador.

| Critério | Como foi testado | Resultado |
|---|---|---|
| CA-01 | Os 5 valores foram salvos e aparecem na tabela "planejado x real" | ✅ |
| CA-02 | Compras 1.000,00: aviso "(R$ 5.500,00) … (R$ 5.000,00) em R$ 500,00" e salvou mesmo assim | ✅ |
| CA-03 | R$ 300,00 em BRL: taxa 1, sem cotação e sem chamar a API | ✅ |
| CA-04 | ARS 25.000,00 em 16/12/2026 × 0,0035517 = R$ 88,79, com a data da cotação | ✅ |
| CA-05 | Domingo, 13/12/2026: cotação do próprio dia (Frankfurter v2), com a data mostrada (v0.5) | ✅ |
| CA-06 | API simulada fora do ar: mensagem, campo "Cotação (R$ por 1 ARS)", aviso de cotação não oficial e gasto salvo com o selo "cotação manual"; simulação desfeita | ✅ |
| CA-07 | USD numa viagem em ARS: "Escolha a moeda do gasto."; viagem em BRL sem o campo de moeda | ✅ |
| CA-08 | Descrição vazia, valor 0, data de amanhã e ARS 0,01: cada um com a sua mensagem | ✅ |
| CA-09 | Só descrição: taxa igual; só valor: 30.000 × mesma taxa = R$ 106,55; data nova: cotação buscada de novo | ✅ |
| CA-10 | Ação de apagar testada (o gasto some e o painel recalcula); o "Cancelar" da caixa só funciona no navegador | 🔶 |
| CA-11 | Conta B na edição de um gasto da Conta A: "Gasto não encontrado"; apagar também recusado | ✅ |
| CA-12 | Orçamento R$ 2.000,00 e gastos de R$ 2.320,00: "Passou R$ 320,00 do orçamento" | ✅ |
| CA-13 | "Comida passou R$ 120,00 do planejado (R$ 820,00 de R$ 700,00)."; Compras sem planejado e Hospedagem dentro do planejado sem alerta | ✅ |
| CA-14 | Títulos, legenda e tabelas com os 3 dias crescentes conferidos; as barras e linhas são desenhadas só no navegador | 🔶 |
| CA-15 | Linha de 91 pontos com menor, maior e última cotação em texto; viagem em BRL sem cartão e sem gráfico | ✅ |
| CA-16 | API simulada fora do ar: só o cartão de cotação e o gráfico de câmbio com erro e "Tentar novamente"; o resto normal; simulação desfeita | ✅ |
| CA-17 | Conta sem viagens: exemplo criado (selo, 15/12 a 21/12/2026, 5 planejados, 10 gastos, alerta de Comida, gráficos); ao apagar, o botão volta | ✅ |
| CA-18 | API simulada fora do ar: mensagem e nada gravado; falha forçada na gravação: viagem apagada, nada sobrou | ✅ |
| CA-19 | Crédito "Frankfurter (frankfurter.dev)" na página; as URLs levam só moeda e datas (`lib/apis/frankfurter.ts`) | ✅ |
| CA-20 | Gasto de 2 meses antes aceito; data de amanhã recusada | ✅ |
| CA-21 | Destino trocado para Montevidéu: gasto novo oferece BRL e UYU; o gasto em ARS continua aceitando ARS e manteve a taxa | ✅ |
| CA-22 | "1 ARS = R$ 0,0035" e o aviso de IOF no painel e no formulário; viagem em BRL sem o aviso | ✅ |

---

## Fora do escopo

- IOF, spread e tarifas do cartão: a cotação é de referência, não o valor cobrado pelo banco.
- Dividir gastos entre as amigas (briefing).
- Moedas além das 6 da spec 002, e gasto numa terceira moeda (ex.: USD numa viagem a Buenos Aires).
- Categorias personalizadas.
- Anexar comprovante ou foto do gasto.
- Exportar gastos (CSV, PDF).
- Gastos recorrentes ou parcelados.
- Atualizar sozinho a cotação de gastos já salvos.
- Lançar gastos sem viagem.

---

## Perguntas em aberto

### Decididas pela usuária em 18/12/2026 (rodada 1)
1. **a** — Gasto com qualquer data até hoje, inclusive antes da viagem (RN-07).
2. **a** — Ao editar, a cotação só é buscada de novo se mudar a data ou a moeda (RN-13).
3. **c** — Categoria sem planejado (R$ 0,00) não gera alerta (RN-04, RN-18).
5. **a** — O botão "Criar viagem de exemplo" aparece sempre que a conta não tiver viagens (RN-21).

### Decididas pela usuária em 18/12/2026 (rodada 2)
4. **a** — Viagem de exemplo em Buenos Aires, em andamento (RN-22).
11. **a** — Cotação sempre por 1 unidade, com 4 casas (RN-10A).
12. **a** — Trocar a moeda da viagem mantém os gastos antigos como estão (RN-06A).
13. **a** — Aviso de cotação de referência no painel e no formulário (RN-10B).
14. **a** — Ordem: Cabeçalho, Painel, Clima, Feriados (Telas, item 2).

### Decidida pela usuária em 18/12/2026 (rodada 3)
15. **a** — O gasto numa moeda antiga continua aceito na edição, só para ele (RN-06A).

Spec aprovada pela usuária em 18/12/2026 ("aprovo a spec 003").

### Decisões técnicas (rodada 1)

Não foram respondidas uma a uma. A spec foi aprovada com elas no documento, e o plano as adota como recomendadas. A usuária pode revê-las na revisão do plano.

6. **Migration nova** com `viagens.exemplo`, `gastos.data_cotacao` e o limite de 80 caracteres na descrição (seção Dados). **Recomendação:** fazer. A data da cotação é a forma honesta de mostrar fins de semana (RN-10), e o limite no banco protege a RN-05.
7. **Módulo único `lib/apis/frankfurter.ts`** com as três chamadas (cotação de uma data, de hoje e série), timeout de 8 s e cache de 1 dia, 1 hora e 1 dia. **Recomendação:** sim. Segue o padrão da spec 002 (um módulo por API, regra 04).
8. **Conversão feita só no servidor, na Server Action que salva o gasto.** O navegador nunca envia taxa nem valor em reais, a não ser na cotação manual (RN-11). **Recomendação:** sim, pelo mesmo motivo de o `user_id` nunca vir do navegador: evita valores forjados.
9. **Viagem de exemplo sem dados pela metade (RN-25):** buscar primeiro a série de câmbio (1 chamada) e só gravar depois. Se algo falhar ao gravar, apagar a viagem (o `on delete cascade` leva orçamentos e gastos). **Recomendação:** sim. Evita criar uma função no banco só para isso, e as chamadas à API acontecem antes de qualquer gravação.
10. **Cores:** planejado azul e real laranja (regra 05); a linha do orçamento no gráfico acumulado em azul tracejado (é planejado); o câmbio numa cor neutra (cinza-azulado escuro), conferida no validador de paleta. **Recomendação:** sim. Mantém "a mesma coisa sempre com a mesma cor" em todo o app.
