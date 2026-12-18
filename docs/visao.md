# Visão do Produto — Viajou!

**Status:** Aprovado em 14/12/2026  
**Data:** 14/12/2026  
**Documento relacionado:** [briefing.md](./briefing.md)

---

## 1. O problema

Quem organiza uma viagem em grupo com orçamento apertado precisa responder o tempo todo a três perguntas práticas:

1. **"Vai fazer frio?"** — para planejar passeios e mala com antecedência (inclusive meses antes da viagem).
2. **"Quanto isso dá em reais?"** — para entender o custo real de hospedagem, comida e passeios quando o destino usa outra moeda.
3. **"O dinheiro vai dar?"** — para acompanhar o orçamento por categoria antes e durante a viagem e perceber rápido se algum gasto passou do planejado.

Hoje essas respostas ficam espalhadas em várias ferramentas desconexas: aplicativo de clima, conversor de moeda, aplicativo de dividir contas, conversas no WhatsApp, dezenas de abas abertas e uma planilha que ninguém mantém atualizada durante a viagem.

---

## 2. O nicho

- **Quem usa exatamente:** Universitários de **18 a 25 anos** que viajam em grupo de amigos com orçamento fechado, juntado durante meses (inspiração na persona **Júlia**, 20 anos). Costumam estar na primeira ou segunda viagem internacional — quase sempre para países vizinhos como **Argentina, Chile e Uruguai** — ou em viagens nacionais aproveitando **feriados prolongados**. Cada participante gerencia sua própria conta, suas viagens e seus gastos.
- **Por que esse grupo:** Por terem orçamento curto e fechado, qualquer variação de câmbio, gasto não planejado ou surpresa climática compromete a viagem. Ao mesmo tempo, planejam com meses de antecedência e precisam de uma ferramenta rápida no celular para usar no dia a dia da viagem, sem custo de assinatura.
- **O que usa hoje:** Aplicativos separados de previsão do tempo, conversores de moeda genéricos, aplicativos de divisão de despesas, mensagens soltas no WhatsApp e planilhas manuais que acabam abandonadas.

---

## 3. Proposta de valor

> **Juntar previsão ou histórico do clima do destino, conversão de moedas para reais e controle visual do orçamento por categoria em um só lugar — em português, feito para o celular e gratuito.**

---

## 4. Hipóteses a validar com usuários

1. **Centralização:** Reunir clima, câmbio em reais e orçamento no mesmo fluxo reduz o abandono e substitui as "dez abas abertas" e a planilha sem atualização.
2. **Uso durante a viagem:** Com interface pensada para celular e conversão automática de moeda estrangeira para reais, os usuários lançam gastos reais durante a viagem em vez de deixar o controle para depois.
3. **Leitura por gráficos e alertas:** Exibir planejado versus real em gráficos simples e avisar quando uma categoria passa do planejado ajuda o grupo/usuário a corrigir gastos mais rápido do que olhar apenas números soltos.
4. **Planejamento antecipado:** Para viagens marcadas com meses de antecedência (além da janela de previsão de 16 dias), mostrar o histórico climático daquela época do ano já orienta o planejamento e a escolha de roupas/passeios.
5. **Descoberta de feriados nacionais:** Destacar feriados nacionais (e possíveis emendas) em viagens dentro do Brasil traz valor prático imediato para quem planeja viagens curtas.

---

## 5. Critério de validação do MVP

Por decisão da dona do produto (14/12/2026), o MVP da Fase 1 será utilizado **apenas para testes, sem uma métrica numérica ou meta formal definida**. A validação das hipóteses ocorrerá por uso direto e observação qualitativa nos testes.

---

## 6. Escopo por fase

### Fase 1 (MVP)
- **Conta individual:** cadastro e login com e-mail, senha e `username` único; isolamento total para que cada pessoa acesse apenas suas próprias viagens e gastos.
- **Planejamento da viagem:** cadastro de viagem com destino (busca de cidades) e período, sem limite de viagens ou lançamentos por conta.
- **Clima do destino:** previsão do tempo (até 16 dias) para datas próximas e referência histórica de **1 ano anterior** para viagens planejadas com mais antecedência.
- **Câmbio para reais (BRL):** consulta de cotação atual e histórica para **BRL, ARS, CLP, UYU, USD e EUR**, com conversão automática para reais. Caso a API falhe, a usuária pode digitar uma cotação manual acompanhada de aviso de que não é oficial.
- **Orçamento e gastos por categoria:** separação do orçamento em **5 categorias fixas** (**hospedagem, transporte, comida, passeios e compras**); lançamento de gastos na moeda do destino ou em reais; cálculo em tempo real do total gasto e do saldo restante; aviso visual quando uma categoria ultrapassa o planejado.
- **Gráficos e acessibilidade:** visualização gráfica com Recharts (sempre acompanhada de valores em texto/tabela e créditos das fontes de dados).
- **Feriados no Brasil:** identificação de feriados nacionais no período da viagem quando o destino for nacional, sinalizando possibilidade de emenda quando cair na **terça-feira** ou **quinta-feira**.
- **Experiência mobile-first e gratuita:** interface responsiva em português do Brasil (a partir de 360 px de largura), operando integralmente nos planos gratuitos das ferramentas e APIs.

### Fase 2 (Pós-MVP)
- Geração de **roteiro de viagem** e **lista da mala** considerando o clima do destino.
- **Compartilhamento de roteiro** com as amigas sem expor valores financeiros ou gastos da usuária.
- **Aviso de privacidade e exclusão completa da conta** e de todos os dados (adequação à LGPD).
- **Recuperação de senha por e-mail** (com serviço de e-mail próprio).
- **Publicação remota na Vercel (via GitHub)** e revisão da arquitetura de APIs (incluindo planos comerciais caso o produto passe a monetizar).

### Fora do escopo
- Compra de passagens, reserva de hotéis ou qualquer fluxo de pagamento.
- Divisão de contas ou acerto financeiro entre amigas.
- Aplicativo nativo publicado nas lojas de celular (App Store / Google Play).

---

## 7. Perguntas em aberto

Nenhuma pergunta em aberto. Decisões registradas pela usuária em 14/12/2026:
1. MVP será usado apenas para testes, sem métrica numérica.
2. Categorias iniciais da Fase 1 serão fixas (`hospedagem`, `transporte`, `comida`, `passeios`, `compras`).
3. Moedas suportadas na Fase 1: `BRL`, `USD`, `EUR` (somadas a `ARS`, `CLP` e `UYU` previstas no briefing).
4. Feriado nacional é marcado como emendável quando cai na terça-feira ou quinta-feira.
5. Não haverá limite de viagens ou lançamentos por conta na Fase 1.
