# Regra 05 — Interface e gráficos

## Interface
- Textos em português do Brasil. Celular primeiro; funcionar bem a partir de 360 px de largura.
- Dinheiro: Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }) → R$ 1.234,56. Datas: dd/mm/aaaa.
- Toda tela e todo bloco que depende de dados tem os estados: carregando, vazio (com convite para a ação), erro e sucesso.
- Contraste legível e botões com pelo menos 44 px de altura no celular.

## Gráficos (Recharts)
- Cada gráfico responde a uma pergunta, escrita na spec, e tem um título que diz o que mostra.
- Forma: tempo no eixo horizontal → linha; comparar categorias → barras; um número só → cartão, sem gráfico.
- NUNCA dois eixos Y no mesmo gráfico. Medidas de unidades diferentes (°C e %) vão em gráficos separados.
- Unidade no eixo ou no título. Valores do tooltip formatados (R$, °C, %).
- Legenda só com duas ou mais séries. A mesma coisa tem sempre a mesma cor em todo o app (planejado sempre azul, real sempre laranja).
- Os valores de cada gráfico também ficam disponíveis em texto ou tabela, para quem não enxerga o gráfico.
- Componentes de gráfico rodam no navegador: marque-os como componentes de cliente.