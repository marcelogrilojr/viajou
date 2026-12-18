# Briefing — Viajou!

## A usuária que inspirou o produto
Júlia, 20 anos, universitária. Vai viajar com três amigas para Buenos Aires em julho e já planeja as próximas.

## O nicho
Universitários de 18 a 25 anos que viajam em grupo de amigos, com orçamento fechado juntado durante meses. Primeira ou segunda viagem internacional, quase sempre para países vizinhos (Argentina, Chile, Uruguai), ou viagens nacionais em feriados prolongados.
Eles fazem três perguntas o tempo todo: "vai fazer frio?", "quanto isso dá em reais?" e "o dinheiro vai dar?". Hoje as respostas estão espalhadas: app de clima, conversor de moeda, app de dividir contas e uma planilha que ninguém atualiza.
A aposta do Viajou!: juntar as três respostas num só lugar, em português, em reais, no celular e de graça. É uma hipótese a ser validada com usuários de verdade.

## Nas palavras dela
"Toda viagem é a mesma bagunça: um grupo no WhatsApp, uma planilha que ninguém atualiza e dez abas abertas. Eu queria um app onde eu digo para onde vou e quando, e ele já me mostra como vai estar o tempo, quanto vale a moeda de lá em reais e se o meu dinheiro dá."

"Eu quero separar o orçamento por tipo de gasto: hospedagem, transporte, comida, passeios, compras. Durante a viagem, quero lançar o que gastei, até em pesos, e ver na hora quanto já foi e quanto sobra. Se eu passar do que planejei em alguma coisa, quero ser avisada."

"Quero ver isso em gráficos, porque número solto eu não leio. E cada uma de nós vai ter a própria conta: as minhas viagens e os meus gastos são meus."

"Às vezes eu planejo com meses de antecedência. Sei que ninguém sabe o tempo daqui a três meses, mas queria ter pelo menos uma ideia de como costuma ser naquela época."

"Quando a viagem é aqui no Brasil, feriado faz toda a diferença: se tiver um no meio, quero saber. E se der para emendar, melhor ainda."

## Fase 2
"Queria que o app montasse um roteiro e a lista da mala para mim, pensando no clima. E mandar o roteiro para as meninas sem mostrar quanto eu gastei."

## Restrições técnicas
- Web app responsivo; uso principal no celular.
- Next.js + Supabase (Postgres e Auth com e-mail e senha) + gráficos com Recharts.
- APIs públicas, gratuitas e sem chave para uso não comercial:
  - Open-Meteo Geocoding (buscar cidades): https://open-meteo.com/en/docs/geocoding-api
  - Open-Meteo Forecast (previsão, até 16 dias): https://open-meteo.com/en/docs
  - Open-Meteo Historical/Archive (clima de datas passadas): https://open-meteo.com/en/docs/historical-weather-api
  - Frankfurter v2 (câmbio, inclusive de datas passadas): https://frankfurter.dev — use a v2 (api.frankfurter.dev/v2); a v1 não tem peso argentino, chileno nem uruguaio.
  - BrasilAPI Feriados nacionais: https://brasilapi.com.br/docs#tag/Feriados-Nacionais
- Fase 1 nos planos gratuitos. Os planos gratuitos dessas APIs são para uso não comercial: se o app passar a ganhar dinheiro (anúncios, assinatura), o ADR 0002 precisa prever a troca para planos comerciais.
- Nenhum dado pessoal enviado a APIs externas.
- Todos os dados de teste são fictícios.

Também na fase 2: aviso de privacidade e exclusão da conta com todos os dados (LGPD), e recuperação de senha por e-mail (depende de um serviço de e-mail próprio).

## Fora do escopo
- Comprar passagens ou reservar hotéis; pagamentos.
- Dividir gastos entre as amigas.
- Aplicativo nas lojas de celular.