# ADR 0002 — APIs externas (clima, geocodificação, câmbio e feriados)

**Status:** Aprovado em 14/12/2026  
**Data:** 14/12/2026  
**Documentos relacionados:** [briefing.md](../briefing.md), [visao.md](../visao.md), [04-apis-externas.md](../../.agents/rules/04-apis-externas.md)

---

## Contexto

O Viajou! depende de dados externos para responder às perguntas centrais da usuária sobre o destino: busca de cidades, previsão do tempo, histórico climático para viagens planejadas com antecedência, conversão de moedas para reais (incluindo moedas sul-americanas) e feriados nacionais no Brasil.

Pelas restrições do briefing e da Regra 04:
- Todas as chamadas saem exclusivamente do servidor (`lib/apis/`), nunca do navegador.
- Nenhuma API pode receber dados pessoais (nome, e-mail, valores de gastos) — apenas nome de cidade, coordenadas, datas (`AAAA-MM-DD`) e códigos de moeda.
- Todas as chamadas têm **timeout de 8 segundos**.
- O uso na Fase 1 ocorre integralmente em **planos gratuitos e sem chave** para uso não comercial. Caso o aplicativo passe a gerar receita (anúncios ou assinatura), este ADR deverá ser revisado/substituído para prever migração para planos comerciais.
- A interface deve creditar todas as fontes utilizadas: **Open-Meteo (CC BY 4.0)**, **GeoNames**, **Frankfurter** e **BrasilAPI**.

---

## Decisão

Adotar exclusivamente as cinco APIs públicas abaixo, com os respectivos endpoints conferidos na documentação oficial:

### 1. Open-Meteo Geocoding API
- **O que fornece:** busca de cidades por nome, retornando coordenadas geográficas (`latitude`, `longitude`), país e fuso horário para alimentar as consultas de clima.
- **Endpoint oficial:** `GET https://geocoding-api.open-meteo.com/v1/search`
  - Parâmetros principais: `name` (obrigatório), `count=5` (padrão definido para manter a lista enxuta em telas de 360 px), `language=pt`, `countryCode` (opcional, ISO 3166-1 alpha-2), `format=json`.
- **Precisa de chave?** Não (no plano gratuito não comercial).
- **Limites e cache:**
  - Plano gratuito estritamente não comercial, compartilhando os limites do Open-Meteo: **10.000 chamadas/dia**, **5.000/hora** e **600/minuto**.
  - Base geográfica originada do **GeoNames** (licença CC BY), exigindo crédito a Open-Meteo e GeoNames.
  - Regras do app: disparar busca somente a partir de **2 letras** digitadas e após **400 ms** de debounce; cache de **1 dia** no servidor; timeout de **8 s**.
- **O que o app faz se falhar ou demorar:** exibe mensagem amigável apenas no bloco de busca de cidades ("Não foi possível buscar cidades agora. Tente novamente em instantes."), sem travar o restante da tela.
- **Alternativa considerada:** **Nominatim (OpenStreetMap)** ou **GeoNames API direta** — o Nominatim impõe política estrita de no máximo 1 requisição/segundo e exige cabeçalhos/política rígida para autocomplete; o GeoNames direto exige cadastro de `username` na URL e possui limite gratuito de créditos diários.

### 2. Open-Meteo Weather Forecast API
- **O que fornece:** previsão do tempo diária para viagens próximas (até **16 dias** à frente), como temperaturas mínima/máxima e precipitação.
- **Endpoint oficial:** `GET https://api.open-meteo.com/v1/forecast`
  - Parâmetros principais: `latitude` e `longitude` (obrigatórios), `daily` (ex.: `temperature_2m_max,temperature_2m_min,precipitation_sum`), `timezone` (**obrigatório** quando `daily` é usado, ex.: fuso IANA do destino ou `auto`), `start_date` e `end_date` (`AAAA-MM-DD`) ou `forecast_days`.
- **Precisa de chave?** Não (no plano gratuito não comercial).
- **Limites e cache:**
  - Uso não comercial gratuito; **10.000 chamadas/dia**, **5.000/hora** e **600/minuto** (consultas com múltiplos locais ou muitas variáveis têm peso maior na cota).
  - Licença **CC BY 4.0** (exige crédito visível ao Open-Meteo na tela).
  - Cache no servidor de **1 hora**; timeout de **8 s**.
- **O que o app faz se falhar ou demorar:** exibe aviso amigável apenas no cartão/gráfico de previsão do tempo, mantendo câmbio, orçamento e gastos funcionando normalmente.
- **Alternativa considerada:** **OpenWeatherMap** ou **WeatherAPI** — ambas exigem criação e gestão de chave de API (`API key`) mesmo no plano gratuito e costumam limitar a previsão gratuita a menos dias (ex.: 5 dias no OpenWeatherMap gratuito).

### 3. Open-Meteo Historical Weather (Archive) API
- **O que fornece:** dados climáticos históricos de reanálise (desde `1940-01-01`) usando **apenas 1 ano anterior** ao período da viagem para dar referência de como costuma ser o clima naquela época do ano quando a viagem está fora da janela de 16 dias da previsão.
- **Endpoint oficial:** `GET https://archive-api.open-meteo.com/v1/archive`
  - Parâmetros principais: `latitude`, `longitude`, `start_date` e `end_date` (`AAAA-MM-DD`, obrigatórios), `daily` ou `hourly` (ao menos um obrigatório), `timezone` (obrigatório ao usar `daily`, ex.: fuso do destino ou `auto`).
- **Precisa de chave?** Não (no plano gratuito não comercial).
- **Limites e cache:**
  - Mesmos limites e termos não comerciais do Open-Meteo (**10.000 chamadas/dia**, **5.000/hora**, **600/minuto**, licença **CC BY 4.0**).
  - Cache no servidor de **1 dia** (séries históricas); timeout de **8 s**.
- **O que o app faz se falhar ou demorar:** mostra mensagem amigável apenas no bloco de histórico climático ("Não foi possível carregar a referência climática histórica agora."), preservando o restante da viagem.
- **Alternativa considerada:** **Visual Crossing** ou **Meteostat** — o Visual Crossing exige chave de API e tem cota gratuita diária baixa (1.000 registros/dia); o Meteostat exige cadastro/chave via RapidAPI na API HTTP padrão.

### 4. Frankfurter v2 API
- **O que fornece:** cotações de câmbio atualizadas e séries históricas de taxas de câmbio (incluindo peso argentino, chileno e uruguaio, ausentes na v1) para conversão de orçamentos e gastos para reais (`BRL`).
- **Endpoints oficiais (base `https://api.frankfurter.dev/v2`):**
  - `GET https://api.frankfurter.dev/v2/rates` — cotações atuais ou históricas; parâmetros: `base` (padrão `EUR`), `quotes` (lista separada por vírgula), `date` (`AAAA-MM-DD` para um dia específico), `from` e `to` (`AAAA-MM-DD` para intervalo histórico), `providers` (opcional).
  - `GET https://api.frankfurter.dev/v2/rate/{base}/{quote}` — cotação de um par específico.
  - `GET https://api.frankfurter.dev/v2/currencies` — moedas suportadas.
  - `GET https://api.frankfurter.dev/v2/coverage` — disponibilidade de datas históricas por moeda/provedor.
- **Precisa de chave?** Não.
- **Limites e cache:**
  - Serviço público open source sem cota numérica rígida publicada, porém sujeito a **rate limiting** por política de uso justo contra abuso/varreduras.
  - Cache no servidor: **1 hora** para câmbio do dia e **1 dia** para séries históricas; timeout de **8 s**; crédito à **Frankfurter** na tela.
- **O que o app faz se falhar ou demorar:** exibe aviso amigável no bloco de conversão/câmbio; na hora de lançar um gasto em moeda estrangeira, permite que a usuária **digite uma cotação manualmente**, exibindo uma mensagem clara na tela informando que **não se trata de uma cotação oficial**, sem travar as demais áreas da página.
- **Alternativa considerada:** **Frankfurter v1**, **AwesomeAPI** ou **ExchangeRate-API** — a Frankfurter v1 não suporta pesos argentino, chileno e uruguaio; a AwesomeAPI e a ExchangeRate-API têm limites restritos no plano gratuito ou passaram a exigir chave de API para uso contínuo/histórico.

### 5. BrasilAPI — Feriados Nacionais
- **O que fornece:** lista oficial de feriados nacionais do Brasil para um ano específico (incluindo feriados móveis como Carnaval, Páscoa e Corpus Christi), permitindo alertar quando uma viagem nacional coincide com feriado ou possibilidade de emenda (**terça-feira** ou **quinta-feira**, além de destacar segunda ou sexta-feira como feriado prolongado).
- **Endpoint oficial:** `GET https://brasilapi.com.br/api/feriados/v1/{ano}`
  - Parâmetro de rota: `{ano}` com 4 dígitos (ex.: `2026`).
  - Campos da resposta: `date` (`AAAA-MM-DD`), `name` (nome do feriado) e `type` (`"national"`).
- **Precisa de chave?** Não.
- **Limites e cache:**
  - Projeto open source gratuito ("como está"), sem chave; proibido fazer *crawling*, varredura em massa ou chamadas em loop; protegido por camada anti-abuso (pode retornar `429 Too Many Requests` em picos).
  - Cache no servidor de **1 dia** (recomendado inclusive pela própria documentação para feriados fixos/anuais); timeout de **8 s**; crédito à **BrasilAPI** na tela.
- **O que o app faz se falhar ou demorar:** mostra aviso amigável apenas no bloco de feriados da viagem nacional, mantendo clima, câmbio e orçamento operacionais.
- **Alternativa considerada:** **lista fixa mantida no código** ou **Calendarific API** — lista estática exigiria manutenção manual anual e cálculo de datas móveis; Calendarific exige chave de API e possui limite mensal pequeno no plano gratuito.

---

## Consequências

### Positivas
- Zero custo de APIs na Fase 1 e nenhuma chave secreta externa para gerenciar no `.env.local`.
- Proteção contra falhas parciais: timeout de 8 s e isolamento por bloco evitam que a indisponibilidade de uma API derrube o app inteiro.
- Cache no servidor reduz drasticamente o consumo de cota e melhora a latência no celular.

### Negativas e riscos
- **Restrição não comercial do Open-Meteo:** impede monetização direta (anúncios/assinatura) usando os endpoints gratuitos; qualquer modelo pago exigirá novo ADR com planos comerciais.
- **Cobertura e disponibilidade de moedas na Frankfurter v2:** moedas com menor liquidez ou provedores específicos podem ter janelas históricas menores ou lacunas em feriados/fins de semana bancários (verificável via `/v2/coverage`).
- **Indisponibilidade sem SLA:** serviços públicos gratuitos como BrasilAPI e Frankfurter funcionam "como estão", exigindo tratamento cuidadoso de erro e cache eficiente.

---

## Perguntas em aberto

Nenhuma pergunta em aberto. Decisões registradas pela usuária em 14/12/2026:
1. Histórico climático (Open-Meteo Archive) usa apenas **1 ano anterior** como referência.
2. Em falha da Frankfurter v2 no lançamento de gasto, a usuária pode digitar uma cotação manual com aviso de **cotação não oficial**.
3. Feriados nacionais na **terça-feira** ou **quinta-feira** são sinalizados como emendáveis (e segunda/sexta como feriado prolongado).
4. Busca de cidades usa `language=pt` e `count=5` como padrão.
