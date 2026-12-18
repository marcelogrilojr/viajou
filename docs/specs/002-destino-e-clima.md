# Spec 002 — Destino e clima

- **Número:** 002
- **Título:** Destino e clima (criar viagem, Minhas viagens, clima do período e feriados)
- **Status:** aprovada (18/12/2026)
- **Versão:** 0.3 (respostas das rodadas 1 e 2 incorporadas)
- **Data:** 18/12/2026
- **Documentos relacionados:**
  - [briefing.md](../briefing.md)
  - [visao.md](../visao.md)
  - [0001-stack.md](../adr/0001-stack.md)
  - [0002-apis-externas.md](../adr/0002-apis-externas.md)
  - [0003-login-e-dados-por-usuario.md](../adr/0003-login-e-dados-por-usuario.md)
  - [001-contas-e-dados.md](./001-contas-e-dados.md)
  - [modelo-dados.md](../modelo-dados.md)
  - Regras [04-apis-externas.md](../../.agents/rules/04-apis-externas.md) e [05-interface-e-graficos.md](../../.agents/rules/05-interface-e-graficos.md)

---

## Objetivo

Permitir que a usuária logada crie, edite e apague uma viagem escolhendo a cidade de verdade numa busca, com datas, orçamento total em reais e moeda do destino, e veja as próprias viagens em "Minhas viagens". Na página de cada viagem, ela vê o clima do período, como previsão quando a viagem está perto ou como foi no mesmo período do ano anterior quando está longe, e, para destinos no Brasil, os feriados nacionais do período. Responde à pergunta "vai fazer frio?" do briefing e prepara a base para a spec 003 (gastos, câmbio e painel).

---

## Histórias de usuário

- **Como** viajante, **quero** digitar o nome da cidade e escolher entre as opções encontradas, **para** não errar o destino quando existem cidades com o mesmo nome.
- **Como** viajante, **quero** informar as datas, o orçamento total em reais e a moeda do destino (já sugerida), **para** criar a viagem rápido pelo celular.
- **Como** viajante, **quero** corrigir os dados de uma viagem ou apagá-la, **para** manter a lista certa quando os planos mudam.
- **Como** viajante, **quero** ver todas as minhas viagens, da mais próxima para a mais distante, **para** abrir rápido a próxima.
- **Como** viajante que planeja com antecedência, **quero** ver como foi o clima naquela época no ano passado quando ainda não há previsão, **para** ter pelo menos uma ideia de como costuma ser (fala da Júlia no briefing).
- **Como** viajante com viagem próxima, **quero** ver a previsão de máxima, mínima e chance de chuva de cada dia, **para** decidir roupas e passeios.
- **Como** viajante com destino no Brasil, **quero** ver os feriados nacionais do período e quais permitem emendar, **para** aproveitar melhor a viagem.

---

## Regras de negócio

### Criar viagem
- **RN-01 (Campos obrigatórios):** para criar uma viagem, a usuária informa: nome da viagem (texto, 1 a 80 caracteres após remover espaços das pontas), destino escolhido na busca de cidades, data de início, data de fim, orçamento total em reais e moeda do destino. Todos são obrigatórios.
- **RN-02 (Busca de cidades):** a busca só é feita a partir de **2 caracteres** digitados e depois de **400 ms** sem digitar (regra 04). A busca mostra no máximo **5** resultados (ADR 0002), em português (`language=pt`). Cada resultado mostra **cidade, estado/região e país** (ex.: "Santa Maria · Rio Grande do Sul · Brasil"), para diferenciar homônimos. Com 2 caracteres, a API só encontra nomes exatos; a partir de 3, encontra pelo começo do nome, sem diferenciar acentos (ex.: "Sao Paulo" encontra "São Paulo").
- **RN-03 (Destino só pela busca):** o destino só é aceito se tiver sido escolhido na lista de resultados. Texto digitado sem escolher um resultado não cria viagem. Ao salvar, o servidor guarda cidade, estado/região, país, código do país, latitude, longitude e fuso horário do resultado escolhido.
- **RN-04 (Datas):** a data de fim deve ser igual ou posterior à de início (já garantido no banco pela spec 001). Ao criar, a **data de início não pode ser antes de hoje** (decisão da usuária, pergunta 2: bloquear). "Hoje" é calculado no fuso horário do destino (T5). **Na edição** (pergunta 7: a), essa regra só vale se a data de início for alterada: mantida a data original, a viagem salva mesmo que já tenha começado; alterada, a nova data não pode ser antes de hoje. Não há duração máxima de viagem (pergunta 9: a).
- **RN-05 (Orçamento total):** valor em reais maior ou igual a R$ 0,00 (R$ 0,00 é permitido, por exemplo para um orçamento ainda não definido; pergunta 8: a), com até 2 casas decimais, digitado no formato brasileiro (ex.: 7.500,00).
- **RN-06 (Moeda do destino):** a moeda é uma das 6 aceitas na fase 1 (`BRL`, `ARS`, `CLP`, `UYU`, `USD`, `EUR`, conforme spec 001). Ao escolher a cidade, o app **sugere** uma moeda, e a usuária **sempre pode trocar** antes de salvar. A API de cidades **não informa a moeda do país** (conferido na documentação e numa chamada real), então a sugestão vem de uma tabela interna (decisão da usuária, pergunta 3):

  | Código do país | Moeda sugerida |
  | :--- | :--- |
  | `AR` (Argentina) | ARS |
  | `CL` (Chile) | CLP |
  | `UY` (Uruguai) | UYU |
  | `BR` (Brasil) | BRL |
  | `US` (Estados Unidos) | USD |
  | Países da zona do euro (`AT`, `BE`, `CY`, `DE`, `EE`, `ES`, `FI`, `FR`, `GR`, `HR`, `IE`, `IT`, `LT`, `LU`, `LV`, `MT`, `NL`, `PT`, `SI`, `SK`) | EUR |

  Para um país fora da tabela (ex.: Peru), não há sugestão: o campo fica sem moeda escolhida, e a usuária escolhe uma das 6 antes de salvar, com a dica "Não temos a moeda deste país; escolha a que você vai usar (ex.: USD)."
- **RN-07 (Dono da viagem):** a viagem é criada para a conta logada; o `user_id` vem do banco (`default auth.uid()`), nunca do formulário (spec 001, RN-06).

### Editar e apagar viagem (decisão da usuária, pergunta 5: os dois)
- **RN-24 (Editar):** na página da viagem, "Editar" abre o mesmo formulário da criação, já preenchido, com os mesmos campos e as mesmas regras (RN-01 a RN-06). Trocar o destino exige escolher a cidade de novo na busca, e a moeda sugerida é recalculada, mas a usuária pode manter ou trocar. O clima e os feriados da página passam a usar os dados novos.
- **RN-25 (Apagar):** na página da viagem, "Apagar viagem" pede confirmação antes de apagar. Ao confirmar, a viagem é apagada junto com os orçamentos e gastos dela (cascata da spec 001, RN-10), e a usuária volta para Minhas viagens. A confirmação é uma caixa com os botões "Apagar" e "Cancelar" (pergunta 10: a).
- **RN-26 (Só a dona):** editar e apagar só funcionam na viagem da própria conta (RLS da spec 001). O servidor confere a sessão em cada ação (regra 03).

### Minhas viagens
- **RN-08 (Lista):** "Minhas viagens" (página inicial `/`) mostra só as viagens da conta logada, em duas seções (pergunta 6: b):
  - **"Próximas viagens"**: viagens cujo fim é hoje ou depois (inclui as que estão em andamento), da data de início mais próxima para a mais distante;
  - **"Viagens passadas"**: viagens cujo fim já passou, no fim da página, da que terminou mais recentemente para a mais antiga. A seção só aparece se houver alguma.
  - "Hoje" é calculado no fuso de cada destino (T5).
- **RN-09 (Estado vazio):** sem viagens, a página mostra um convite com o botão "Criar primeira viagem", que leva à tela de criar viagem (este botão estava desativado na spec 001 e passa a funcionar aqui).

### Clima
- **RN-10 (Alcance da previsão):** a previsão diária alcança **até hoje + 15 dias** (16 dias contando hoje). Para trás, a mesma API devolve os últimos 92 dias (`past_days` máximo 92 na documentação), o que cobre os dias já vividos de uma viagem em andamento. Conferido em chamada real em 18/12/2026: `start_date` = hoje + 16 devolve erro 400 ("out of allowed range from 2026-09-16 to 2027-01-02"). "Hoje" é calculado no fuso horário do destino (T5).
- **RN-11 (Viagem dentro do alcance):** se **todos** os dias da viagem estão dentro do alcance da previsão (data de fim até hoje + 15), a página mostra a **previsão diária** de cada dia: máxima (°C), mínima (°C) e chance de chuva (%).
- **RN-12 (Viagem fora do alcance):** se **pelo menos um** dia da viagem está além de hoje + 15, a página mostra o clima das **mesmas datas um ano antes** (ADR 0002: só 1 ano anterior): máxima (°C), mínima (°C) e **chuva acumulada (mm)**. O histórico **não tem chance de chuva**: conferido na documentação e numa chamada real, em que o campo volta vazio. Exemplo: viagem de 10/07/2027 a 15/07/2027 → histórico de 10/07/2026 a 15/07/2026.
- **RN-13 (Caso de fronteira):** quando parte dos dias está dentro do alcance e parte fora, a página mostra **só o histórico da viagem inteira** (RN-12), até que o último dia da viagem entre no alcance; a partir desse dia, mostra só a previsão (RN-11). Nunca mistura previsão e histórico na mesma tela (decisão da usuária, pergunta 1). Exemplo: faltam 13 dias para uma viagem de 6 dias → o último dia é hoje + 18 → histórico; 3 dias depois, o último dia vira hoje + 15 → previsão.
  - Consequência de não haver duração máxima (pergunta 9): uma viagem com mais de 16 dias só passa para a previsão quando já estiver em andamento, faltando 15 dias ou menos para o fim.
  - Se uma viagem em andamento começou há mais de 92 dias (limite da previsão para trás), a previsão é pedida a partir de hoje − 92, e os dias anteriores aparecem como "sem dado".
  - Nesse caso, o aviso da RN-14 acrescenta: "A previsão aparece quando faltarem 15 dias ou menos para o último dia da viagem (a partir de dd/mm/aaaa)."
- **RN-14 (Aviso sempre visível):** acima dos gráficos de clima aparece sempre um aviso dizendo qual dado está na tela:
  - previsão: "Previsão do tempo para as datas da viagem";
  - histórico: "Como foi o clima nessas datas no ano passado (dd/mm/aaaa a dd/mm/aaaa). Não é previsão."
- **RN-15 (29 de fevereiro):** se a viagem incluir 29/02 e o ano anterior não tiver esse dia, o histórico usa 28/02 para esse dia, e o aviso informa isso.

### Feriados
- **RN-16 (Só no Brasil):** o bloco de feriados aparece **somente** quando o código do país do destino é `BR`. Para qualquer outro país, o bloco não aparece, e nenhuma chamada à BrasilAPI é feita.
- **RN-17 (Feriados do período):** o app lista os feriados nacionais cuja data está entre a data de início e a de fim da viagem, inclusive. Se a viagem atravessa a virada do ano (ex.: 28/12/2026 a 03/01/2027), o app busca os dois anos.
- **RN-18 (Só nacionais):** a BrasilAPI traz só feriados nacionais. Estaduais e municipais não aparecem, e a tela avisa isso. O app mostra o que a API devolve; em 2027 ela inclui o Carnaval (08 e 09/02) com o tipo "national".
- **RN-19 (Emenda):** conforme ADR 0002 e a visão: um feriado numa **terça** ou **quinta-feira** é marcado como "dá para emendar" (com o dia da ponte: segunda ou sexta). Um feriado numa **segunda** ou **sexta-feira** é marcado como "feriado prolongado". Só são analisados os feriados **dentro do período** da viagem (decisão da usuária, pergunta 4). O dia da ponte é informado mesmo que caia fora do período (ex.: feriado na quinta, último dia da viagem → "dá para emendar (sexta, dd/mm)").

### Acesso e falhas
- **RN-20 (Viagem de outra conta):** abrir o endereço de uma viagem que não existe ou pertence a outra conta mostra "Viagem não encontrada", sem nenhum dado, e nenhuma API externa é chamada.
- **RN-21 (Falha isolada):** cada API tem **timeout de 8 s** (regra 04). Se uma falhar ou demorar, só o bloco dela mostra a mensagem de erro, e o resto da página continua funcionando.
- **RN-22 (Nada pessoal para fora):** para as APIs vão só o nome digitado da cidade, coordenadas, datas, fuso e ano. Nunca nome, e-mail, username, nome da viagem ou orçamento.
- **RN-23 (Créditos):** a página da viagem mostra "Dados de clima: Open-Meteo.com (CC BY 4.0)" e, se o bloco de feriados aparecer, "Feriados: BrasilAPI". A tela de criar viagem mostra "Busca de cidades: Open-Meteo · dados de GeoNames".

---

## Dados

### Mudança proposta na tabela `public.viagens` (nova migration, regra 02)
A spec 001 não criou campo para o orçamento total nem para o estado/região do destino. Proposta (decisão técnica T1):

| Campo | Tipo | Restrições / Padrão | Descrição |
| :--- | :--- | :--- | :--- |
| `orcamento_total_brl` | `numeric(12,2)` | `not null check (orcamento_total_brl >= 0)` | Orçamento total da viagem em reais (RN-05) |
| `destino_regiao` | `text` | nulo permitido | Estado/região do destino (`admin1` da busca); pode faltar em algumas cidades |

Campos já existentes usados nesta spec: `nome`, `destino_cidade`, `destino_pais`, `destino_codigo_pais`, `latitude`, `longitude`, `fuso_horario`, `moeda_destino`, `data_inicio`, `data_fim`. As policies de RLS e os grants da spec 001 continuam valendo; nenhuma tabela nova.

### O que não é guardado
Previsão, histórico de clima e feriados **não** são guardados no banco: vêm das APIs a cada visita, com cache no servidor (tempos na seção de APIs).

---

## APIs externas

Todas as chamadas saem do servidor, num módulo por API em `lib/apis/`. O navegador nunca chama a API externa diretamente (regra 04).

### 1. Open-Meteo Geocoding: busca de cidades
- **Endpoint:** `GET https://geocoding-api.open-meteo.com/v1/search`
- **Parâmetros:** `name` (texto digitado), `count=5`, `language=pt`, `format=json`.
- **Campos usados da resposta** (`results[]`): `name`, `admin1` (pode faltar), `country`, `country_code`, `latitude`, `longitude`, `timezone`.
- **Comportamentos conferidos (documentação + chamada real em 18/12/2026):**
  - 1 caractere: sem resultados. 2 caracteres: só nome exato. 3 ou mais: começo do nome, sem diferenciar maiúsculas nem acentos.
  - Quando nada é encontrado, a resposta vem **sem** a chave `results`.
  - Não existe campo de moeda.
  - Erro: HTTP 400 com `{"error": true, "reason": "..."}`.
- **Limites:** plano gratuito não comercial (ADR 0002); só a partir de 2 caracteres e após 400 ms sem digitar; **cache de 1 dia** por texto buscado.
- **Se falhar ou demorar (8 s):** a lista de resultados mostra "Não foi possível buscar cidades agora. Tente novamente em instantes." O resto do formulário continua preenchível, mas a viagem não pode ser salva sem um destino escolhido (RN-03).

### 2. Open-Meteo Forecast: previsão diária
- **Endpoint:** `GET https://api.open-meteo.com/v1/forecast`
- **Parâmetros:** `latitude`, `longitude`, `daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max`, `timezone` (fuso IANA do destino; **obrigatório** quando há `daily`), `start_date` e `end_date` (AAAA-MM-DD).
- **Campos usados da resposta:** `daily.time[]`, `daily.temperature_2m_max[]` (°C), `daily.temperature_2m_min[]` (°C), `daily.precipitation_probability_max[]` (%).
- **Limites:** até 16 dias (`forecast_days` máximo 16 na documentação; `start_date` fora do alcance devolve 400); **cache de 1 hora**.
- **Se falhar ou demorar (8 s):** o bloco de clima mostra "Não foi possível carregar a previsão do tempo agora." com o botão "Tentar novamente". Feriados e dados da viagem continuam visíveis.

### 3. Open-Meteo Historical (Archive): clima do ano anterior
- **Endpoint:** `GET https://archive-api.open-meteo.com/v1/archive`
- **Parâmetros:** `latitude`, `longitude`, `start_date` e `end_date` (as datas da viagem menos 1 ano), `daily=temperature_2m_max,temperature_2m_min,precipitation_sum`, `timezone` (fuso do destino).
- **Campos usados da resposta:** `daily.time[]`, `daily.temperature_2m_max[]` (°C), `daily.temperature_2m_min[]` (°C), `daily.precipitation_sum[]` (mm).
- **Limites:** a documentação informa atraso de até 5 dias nos dados mais recentes (modelo ERA5). Como o histórico só é usado para datas de um ano atrás, o atraso não afeta esta spec. **Cache de 1 dia.**
- **Se falhar ou demorar (8 s):** o bloco de clima mostra "Não foi possível carregar o clima do ano passado agora." com "Tentar novamente".
- **Valores vazios:** se a API devolver `null` em algum dia, o gráfico deixa o ponto vazio e a tabela mostra "sem dado".

### 4. BrasilAPI: feriados nacionais
- **Endpoint:** `GET https://brasilapi.com.br/api/feriados/v1/{ano}`
- **Parâmetro:** `{ano}` com 4 dígitos (um pedido por ano do período).
- **Campos usados da resposta:** `date` (AAAA-MM-DD), `name`, `type`.
- **Conferência:** a página oficial (brasilapi.com.br/docs) é montada por JavaScript e não pôde ser lida automaticamente. O endpoint e os campos foram conferidos numa chamada real em 18/12/2026 e coincidem com o ADR 0002. Ano fora de 1900–2199 devolve **404** ("Ano fora do intervalo suportado").
- **Limites:** sem chave; proibido chamar em loop; pode responder 429 em picos; **cache de 1 dia**.
- **Se falhar ou demorar (8 s):** o bloco de feriados mostra "Não foi possível carregar os feriados agora." com "Tentar novamente". O clima continua visível.

---

## Telas e estados

Celular primeiro (a partir de 360 px), botões com no mínimo 44 px, datas em dd/mm/aaaa e dinheiro em R$ 1.234,56 (regra 05).

### 1. Minhas viagens (`/`)
- **Carregando:** esqueleto (já existe, spec 001).
- **Vazio:** convite com o botão "Criar primeira viagem" → `/viagens/nova` (RN-09).
- **Erro:** "Não foi possível carregar as suas viagens agora." + "Tentar novamente" (já existe).
- **Sucesso:** o botão "Nova viagem", a seção "Próximas viagens" e, se houver, a seção "Viagens passadas" (RN-08). Se só houver viagens passadas, "Próximas viagens" mostra "Nenhuma viagem pela frente" com o botão "Nova viagem". Cada viagem é um cartão com nome, cidade · estado/região · país, datas e orçamento total em R$. Tocar no cartão abre a página da viagem.

### 2. Criar viagem (`/viagens/nova`)
- **Vazio (inicial):** campos nome, destino (busca), data de início (o calendário não deixa escolher antes de hoje), data de fim, orçamento total (R$) e moeda (desativada até escolher o destino; depois, preenchida com a sugestão da RN-06 ou vazia com a dica para países fora da tabela).
- **Busca de cidades, com estados próprios:**
  - menos de 2 caracteres: dica "Digite pelo menos 2 letras";
  - carregando: "Buscando cidades...";
  - nenhum resultado: "Nenhuma cidade encontrada. Confira o nome ou digite mais letras.";
  - erro: mensagem da API 1;
  - sucesso: até 5 opções com cidade · estado/região · país.
- **Carregando (salvar):** botão desativado com "Criando viagem...".
- **Erro:** mensagem no formulário para campo faltando, destino não escolhido, moeda não escolhida, data de início antes de hoje ("A data de início não pode ser antes de hoje."), data de fim antes da de início ou falha ao salvar.
- **Sucesso:** vai para a página da nova viagem.

### 3. Editar viagem (`/viagens/[id]/editar`)
- **Carregando:** esqueleto do formulário enquanto busca a viagem.
- **Não encontrada:** "Viagem não encontrada" (mesma regra da RN-20).
- **Vazio:** não se aplica (o formulário sempre vem preenchido).
- **Erro:** as mesmas mensagens da criação, com a regra de data da RN-04 para edição; falha ao salvar mantém o que foi digitado.
- **Sucesso:** botão "Salvar alterações" ("Salvando..." enquanto envia) → volta para a página da viagem com os dados novos. Há também o botão "Cancelar", que volta sem salvar.

### 4. Página da viagem (`/viagens/[id]`)
- **Não encontrada:** "Viagem não encontrada" + link para Minhas viagens (RN-20).
- **Cabeçalho (sucesso):** nome, destino, datas, número de dias, orçamento total e moeda, com os botões "Editar" e "Apagar viagem".
- **Apagar (RN-25):** ao tocar em "Apagar viagem", aparece a confirmação ("Apagar esta viagem? Os orçamentos e gastos dela também serão apagados."). Durante o envio, "Apagando...". Em caso de erro, "Não foi possível apagar a viagem agora.", e a viagem continua na tela. Em caso de sucesso, volta para Minhas viagens.
- **Bloco de clima (carrega separado do resto):**
  - carregando: esqueleto dos dois gráficos;
  - erro: mensagem da API 2 ou 3 + "Tentar novamente";
  - vazio: "Sem dados de clima para essas datas." (se a API devolver tudo vazio);
  - sucesso: aviso da RN-14 + os dois gráficos + tabela.
- **Bloco de feriados (só destino BR, carrega separado):**
  - carregando: esqueleto;
  - erro: mensagem da API 4 + "Tentar novamente";
  - vazio: "Nenhum feriado nacional no período da viagem.";
  - sucesso: lista com data (dd/mm/aaaa), dia da semana, nome e a marcação "dá para emendar" ou "feriado prolongado", quando houver;
  - aviso fixo: "Só feriados nacionais. Feriados estaduais e municipais não aparecem."
- **Rodapé:** créditos da RN-23.

### Gráficos (Recharts, componentes de cliente, regra 05)
| Gráfico | Pergunta que responde | Forma | Séries e cores | Unidade |
| :--- | :--- | :--- | :--- | :--- |
| **Temperatura por dia** | "Vai fazer frio ou calor em cada dia?" | Linha (tempo no eixo X) | máxima (vermelho), mínima (azul-claro/ciano); com legenda | °C no título e no tooltip |
| **Chance de chuva por dia** (previsão) | "Vai chover em cada dia?" | Barras por dia | uma série, sem legenda | % (eixo de 0 a 100) |
| **Chuva por dia no ano passado** (histórico) | "Choveu muito nesses dias no ano passado?" | Barras por dia | uma série, sem legenda | mm |

- Nunca dois eixos Y; temperatura e chuva ficam em gráficos separados.
- O gráfico de chuva **muda de título e unidade** conforme o dado: % na previsão, mm no histórico.
- As cores vermelho e ciano não usam o azul nem o laranja, que a regra 05 reserva para planejado × real (spec 003).
- Abaixo dos gráficos, a tabela "Ver como tabela" traz dia, máxima, mínima e chuva, com unidades.

---

## Critérios de aceite

- **CA-01 (Busca com pausa e mínimo de letras: RN-02):**
  - **Dado** a tela de criar viagem,
  - **Quando** eu digitar "B" e depois "Bu", parando de digitar,
  - **Então** com "B" aparece "Digite pelo menos 2 letras" sem buscar; com "Bu", a busca acontece uma vez, depois da pausa de 400 ms, e não a cada tecla.
- **CA-02 (Homônimos: RN-02, RN-03):**
  - **Dado** a busca "Santa Maria",
  - **Quando** os resultados aparecerem,
  - **Então** vejo no máximo 5 opções, cada uma com estado/região e país (ex.: "Santa Maria · Rio Grande do Sul · Brasil" e "Santa Maria · Distrito Federal · Brasil"), e só consigo salvar depois de escolher uma.
- **CA-03 (Criar viagem próxima: RN-01, RN-06, RN-11, RN-16):**
  - **Dado** que estou logada,
  - **Quando** eu criar "Buenos Aires" começando daqui a 5 dias, com 4 dias de duração, orçamento R$ 3.000,00,
  - **Então** a moeda sugerida é ARS; a página da viagem mostra a previsão dos 4 dias com o aviso "Previsão do tempo..."; o gráfico de temperatura tem 2 linhas e o de chuva tem barras em %; não aparece bloco de feriados.
- **CA-04 (Viagem distante: RN-12, RN-14):**
  - **Dado** uma viagem a Buenos Aires de 10/07/2027 a 15/07/2027,
  - **Quando** eu abrir a página da viagem,
  - **Então** aparece o aviso "Como foi o clima nessas datas no ano passado (10/07/2026 a 15/07/2026). Não é previsão.", o gráfico de temperatura com 6 dias e o gráfico "Chuva por dia no ano passado" em mm.
- **CA-05 (Feriado no Brasil: RN-16, RN-17, RN-19):**
  - **Dado** uma viagem a Florianópolis de 19/11/2027 a 22/11/2027,
  - **Quando** eu abrir a página da viagem,
  - **Então** a moeda é BRL; o bloco de feriados lista "20/11/2027 · sábado · Dia da consciência negra" e mostra o aviso de que só os nacionais aparecem.
- **CA-06 (Emenda: RN-19):**
  - **Dado** uma viagem no Brasil de 26/05/2027 a 30/05/2027 (Corpus Christi em quinta, 27/05/2027),
  - **Quando** eu abrir a página da viagem,
  - **Então** Corpus Christi aparece com "dá para emendar (sexta, 28/05)".
- **CA-07 (Virada do ano: RN-17):**
  - **Dado** uma viagem no Brasil de 30/12/2026 a 02/01/2027,
  - **Quando** eu abrir a página da viagem,
  - **Então** aparece "01/01/2027 · sexta · Confraternização mundial", e o app consultou os anos 2026 e 2027.
- **CA-08 (Viagem de outra conta: RN-20):**
  - **Dado** o endereço da página de uma viagem da Conta A,
  - **Quando** eu abrir esse endereço logada com a Conta B,
  - **Então** vejo "Viagem não encontrada", sem nenhum dado da viagem.
- **CA-09 (Falha isolada: RN-21):**
  - **Dado** que a API de clima está fora do ar (simulação temporária no meu computador),
  - **Quando** eu abrir a página de uma viagem no Brasil,
  - **Então** o bloco de clima mostra a mensagem de erro com "Tentar novamente", e o cabeçalho e o bloco de feriados continuam funcionando.
- **CA-10 (Lista e estado vazio: RN-08, RN-09):**
  - **Dado** uma conta sem viagens,
  - **Quando** eu tocar em "Criar primeira viagem" e criar duas viagens, a primeira começando em 10/07/2027 e a segunda em 05/01/2027,
  - **Então** a lista mostra primeiro a de 05/01/2027 e depois a de 10/07/2027.
- **CA-11 (Validação de datas: RN-04):**
  - **Dado** o formulário de criar viagem,
  - **Quando** eu informar data de fim anterior à de início,
  - **Então** a viagem não é criada e aparece "A data de fim não pode ser antes da data de início."
- **CA-12 (Créditos e privacidade: RN-22, RN-23):**
  - **Dado** a página de uma viagem no Brasil,
  - **Quando** eu olhar o rodapé e as chamadas feitas pelo servidor,
  - **Então** os créditos da Open-Meteo (CC BY 4.0) e da BrasilAPI estão visíveis, e nenhuma chamada externa leva nome, e-mail, username, nome da viagem ou orçamento.
- **CA-13 (Caso de fronteira: RN-13):**
  - **Dado** uma viagem que começa daqui a 13 dias e dura 6 dias (último dia = hoje + 18),
  - **Quando** eu abrir a página da viagem,
  - **Então** vejo só o histórico do ano anterior dos 6 dias, com o aviso "Não é previsão" e a frase "A previsão aparece ... (a partir de dd/mm/aaaa)", em que a data é hoje + 3; nenhum dia aparece como previsão.
- **CA-14 (Data de início no passado: RN-04):**
  - **Dado** o formulário de criar viagem,
  - **Quando** eu tentar salvar com a data de início de ontem,
  - **Então** a viagem não é criada e aparece "A data de início não pode ser antes de hoje."
- **CA-15 (País fora da tabela de moedas: RN-06):**
  - **Dado** o formulário de criar viagem,
  - **Quando** eu escolher "Lima · Lima · Peru",
  - **Então** a moeda fica sem sugestão, com a dica "Não temos a moeda deste país...", e só consigo salvar depois de escolher uma das 6 moedas (ex.: USD).
- **CA-16 (Editar: RN-24):**
  - **Dado** a viagem "Buenos Aires" do CA-03,
  - **Quando** eu tocar em "Editar", trocar o nome para "Buenos Aires com as meninas" e o orçamento para R$ 3.500,00 e salvar,
  - **Então** a página da viagem e a lista mostram o nome e o orçamento novos; ao trocar o destino para "Montevidéu · Montevidéu · Uruguai", a moeda sugerida passa a ser UYU, e o clima é o de Montevidéu.
- **CA-17 (Apagar: RN-25, RN-26):**
  - **Dado** uma viagem da Conta A,
  - **Quando** eu tocar em "Apagar viagem" e cancelar a confirmação, e depois tocar de novo e confirmar,
  - **Então** ao cancelar, nada muda; ao confirmar, volto para Minhas viagens sem essa viagem, e o endereço dela passa a mostrar "Viagem não encontrada".
- **CA-18 (Viagens passadas: RN-08):**
  - **Dado** três viagens minhas: uma que começa em 05/01/2027, uma que começa em 10/07/2027 e uma que terminou ontem (ajustada no SQL Editor só para o teste, já que o app não deixa criar no passado),
  - **Quando** eu abrir Minhas viagens,
  - **Então** "Próximas viagens" mostra a de 05/01/2027 e depois a de 10/07/2027, e "Viagens passadas", no fim da página, mostra a que terminou ontem.
- **CA-19 (Editar viagem já iniciada: RN-04, RN-24):**
  - **Dado** uma viagem que começou ontem e termina daqui a 3 dias (ajustada no SQL Editor só para o teste),
  - **Quando** eu editar só o nome e salvar, e depois tentar trocar a data de início para anteontem,
  - **Então** a troca de nome é salva; a troca de data é recusada com "A data de início não pode ser antes de hoje."
- **CA-20 (Orçamento zero: RN-05):**
  - **Dado** o formulário de criar viagem,
  - **Quando** eu informar orçamento total R$ 0,00 e os demais campos válidos,
  - **Então** a viagem é criada e mostra "R$ 0,00" na lista e na página.

### Resultado dos testes (18/12/2026)

Legenda: ✅ passou no teste feito pelo agente · 🔶 parte do servidor ok, falta a usuária conferir no navegador.

| Critério | Como foi testado | Resultado |
|---|---|---|
| CA-01 | `/api/cidades` com "B" devolve lista vazia sem chamar a API; a pausa de 400 ms é do navegador | 🔶 |
| CA-02 | "Santa Maria": 5 cidades, cada uma com região e país; sem destino escolhido, o servidor recusa | 🔶 |
| CA-03 | Viagem próxima a Buenos Aires: previsão com chance de chuva em %, sem bloco de feriados; ARS sugerido pela rota | 🔶 |
| CA-04 | 10–15/07/2027: aviso "10/07/2026 a 15/07/2026. Não é previsão.", chuva em mm | ✅ |
| CA-05 | Florianópolis 19–22/11/2027: "Dia da consciência negra 20/11/2027 · sábado" e aviso dos nacionais | ✅ |
| CA-06 | 26–30/05/2027: Corpus Christi "dá para emendar (sexta, 28/05)" | ✅ |
| CA-07 | 30/12/2026–02/01/2027: "Confraternização mundial 01/01/2027 · sexta · feriado prolongado" | ✅ |
| CA-08 | Conta B abrindo a página e a edição de uma viagem da Conta A: "Viagem não encontrada" | ✅ |
| CA-09 | Endereço da previsão trocado por um inválido: erro + "Tentar novamente" no clima; cabeçalho e feriados normais. Troca desfeita | ✅ |
| CA-10 | Lista em ordem (05/01/2027 antes de 10/07/2027); estado vazio com o link "Criar primeira viagem" | 🔶 |
| CA-11 | Validação do servidor recusa com a mensagem exata | ✅ |
| CA-12 | Créditos da Open-Meteo e da BrasilAPI (só no Brasil); as chamadas levam só coordenadas, datas, fuso e ano | ✅ |
| CA-13 | 31/12/2026–05/01/2027 (hoje + 13 a hoje + 18): só histórico, "a partir de 21/12/2026" | ✅ |
| CA-14 | Validação do servidor recusa início de ontem com a mensagem exata | ✅ |
| CA-15 | Lima: rota devolve sem moeda sugerida; servidor exige uma das 6 moedas | 🔶 |
| CA-16 | Não testado pelo agente (fluxo de tela) | 🔶 |
| CA-17 | Não testado pelo agente (caixa de confirmação) | 🔶 |
| CA-18 | Viagem que terminou ontem aparece em "Viagens passadas"; próximas em ordem | ✅ |
| CA-19 | Validação: manter o início passado é aceito; trocar para anteontem é recusado | 🔶 |
| CA-20 | Viagem com R$ 0,00 criada e mostrada na lista | ✅ |

---

## Fora do escopo

- Orçamento por categoria, gastos, câmbio e painel financeiro (spec 003).
- O que acontece com os gastos já lançados quando a moeda da viagem é trocada na edição (será decidido na spec 003, que cria os gastos).
- Feriados estaduais, municipais e de outros países.
- Clima por hora, alertas meteorológicos e comparação entre destinos.
- Guardar no banco a previsão, o histórico ou os feriados.

---

## Perguntas em aberto

### Decididas pela usuária em 18/12/2026 (rodada 1)
1. **Viagem metade dentro do alcance da previsão → (b):** só o histórico da viagem inteira, até todos os dias entrarem no alcance (RN-13).
2. **Datas no passado → (a):** bloquear; a data de início não pode ser antes de hoje (RN-04).
3. **Sugestão de moeda → (a):** tabela interna de país → moeda. Para países fora da tabela, a usuária escolhe uma das 6 (RN-06), como já dizia o texto da opção.
4. **Emendas → (a):** só os feriados dentro do período da viagem (RN-19).
5. **Editar e apagar → (a):** os dois entram nesta spec (RN-24 a RN-26).

### Decididas pela usuária em 18/12/2026 (rodada 2)
6. **Viagens que já terminaram → (b):** seção "Viagens passadas" no fim da lista (RN-08).
7. **Editar viagem já iniciada → (a):** a regra "início não antes de hoje" só vale se a data de início for alterada (RN-04).
8. **Orçamento R$ 0,00 → (a):** permitido (RN-05).
9. **Duração máxima → (a):** sem limite (RN-04; consequências na RN-13).
10. **Confirmação ao apagar → (a):** caixa com "Apagar" e "Cancelar" (RN-25).

Nenhuma pergunta de produto em aberto.

### Decisões técnicas (aprovadas pela usuária em 18/12/2026: "aprovo as recomendações técnicas")
- **T1. Migration nova em `viagens`:** `orcamento_total_brl numeric(12,2) not null check (>= 0)` e `destino_regiao text` (nulo permitido). **Recomendo**, porque o orçamento total faz parte do escopo e da spec 003 (aviso quando a soma das categorias passar do total), e a região diferencia homônimos na lista. O `not null` sem valor padrão exige a tabela vazia: hoje ela não tem viagens de verdade, e a migration confere isso antes.
- **T2. Busca de cidades por um Route Handler próprio** (`/api/cidades?q=`), que só aceita usuária logada e chama a Open-Meteo no servidor. **Recomendo**, porque a regra 04 proíbe o navegador de chamar a API externa e o Route Handler permite a pausa de 400 ms no cliente.
- **T3. Cache com `"use cache"` + `cacheLife`** nas funções de `lib/apis/` (o projeto usa `cacheComponents: true`), com as coordenadas e datas como chave. **Recomendo**, porque é o caminho documentado no Next 16 instalado. Vou confirmar no guia durante o plano.
- **T4. Timeout com `AbortSignal.timeout(8000)`** em cada `fetch`. **Recomendo**, por ser nativo e sem pacote extra.
- **T5. "Hoje" no fuso do destino** para a regra dos 16 dias. **Recomendo**, porque é o mesmo fuso enviado à API, evitando a viagem "pular" de previsão para histórico por diferença de fuso.
- **T6. Instalar `recharts`** (ADR 0001). **Recomendo**, porque os gráficos são o primeiro uso.
- **T7. Clima e feriados em blocos com `<Suspense>` próprios** na página da viagem. **Recomendo**, porque assim uma API lenta não segura as outras (RN-21).
