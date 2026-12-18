# Regra 04 — APIs externas

- Só as APIs do ADR 0002. Uma API nova exige um ADR novo, aprovado por mim.
- Antes de usar um endpoint ou parâmetro, confira na documentação oficial (links no briefing). Não invente nomes de parâmetros nem de campos. Se não conseguir confirmar, pergunte.
- As chamadas saem do servidor (Server Components ou Route Handlers), num módulo por API em lib/apis/. O navegador nunca chama a API externa diretamente.
- Timeout de 8 segundos. Se a API falhar ou demorar, a tela mostra uma mensagem amigável no lugar daquele bloco, e o resto da página continua funcionando.
- Cache: cidades e feriados por 1 dia; previsão do tempo por 1 hora; câmbio do dia por 1 hora; séries históricas por 1 dia.
- Respeite os limites: nada de chamadas em loop; na busca de cidades, só a partir de 2 letras e depois de 400 ms sem digitar.
- Nunca envie dados pessoais (nome, e-mail, valores de gastos) para APIs externas. Só nome de cidade, coordenadas, datas e códigos de moeda.
- Datas no formato AAAA-MM-DD. Use o fuso horário do destino quando a API pedir.
- Credite as fontes na tela que usa os dados: Open-Meteo (CC BY 4.0), GeoNames, Frankfurter, BrasilAPI.