# Tarefas — Spec 003: Gastos, câmbio e painel

- **Spec relacionada:** [003-gastos-cambio-e-painel.md](./003-gastos-cambio-e-painel.md)
- **Plano relacionado:** [003-gastos-cambio-e-painel-plano.md](./003-gastos-cambio-e-painel-plano.md)

---

## Lista de tarefas

- [x] **1. Migration: `exemplo`, `data_cotacao` e limite da descrição**
  Criar a migration `gastos_cotacao_e_viagem_exemplo`, conferir que não há gasto com descrição acima de 80 caracteres, mostrar o resumo da regra 02 e esperar "aprovo a migration". Depois: `db push --remote` (com dry-run antes) e atualizar `docs/modelo-dados.md`. Pronto quando: `viagens.exemplo` e `gastos.data_cotacao` existem, a RLS continua ativa e o build passa.

- [x] **2. Regras puras: dinheiro, categorias e cotação**
  Alterar `lib/dinheiro.ts` (`lerValor`, `lerCotacao`, `converterParaReais`, `formatarCotacao`) e criar `lib/gastos/categorias.ts` e `lib/gastos/cotacao.ts`. Pronto quando: um script em `.tmp/` confere:
  - ARS 25.000,00 × 0,0046 = R$ 115,00;
  - ARS 0,01 dá menos de R$ 0,01;
  - "1 ARS = R$ 0,0046";
  - os quatro casos de edição da RN-13 (nada muda, só valor, data, moeda).

- [x] **3. Regras puras: validação do gasto e cálculos do painel**
  Criar `lib/gastos/validacao.ts` e `lib/painel/calculos.ts`. Pronto quando: o script confere:
  - data de amanhã recusada e data de 2 meses antes da viagem aceita (CA-20);
  - USD recusado numa viagem em ARS (CA-07);
  - ARS aceito na edição de um gasto antigo depois da troca para UYU (CA-21);
  - os cartões do CA-12 ("passou R$ 300,00");
  - o alerta do CA-13 e nenhum alerta para categoria sem planejado;
  - o aviso de soma do CA-02;
  - o acumulado com 3 dias crescentes (CA-14).

- [x] **4. Módulo `lib/apis/frankfurter.ts`**
  As três funções, com `server-only`, `"use cache"` + `cacheLife`, timeout de 8 s e erro lançado em caso de falha. Pronto quando: o build passa e o script chama cada função uma vez com ARS (uma data útil, um domingo, hoje e 90 dias). O domingo deve devolver a data do dia útil anterior.

- [x] **5. Tipos e consultas de gastos e orçamentos**
  Alterar `lib/viagens/tipos.ts` e `lib/viagens/consultas.ts` (`exemplo`) e criar `lib/gastos/tipos.ts` e `lib/gastos/consultas.ts`. Pronto quando: o build passa e a consulta de um gasto de outra conta devolve null.

- [x] **6. Orçamento por categoria**
  Criar `salvarOrcamentoAction`, `components/gastos/formulario-orcamento.tsx` e `app/viagens/[id]/orcamento/page.tsx`. Pronto quando: o CA-01 e o CA-02 funcionam (valores salvos; aviso de soma sem bloquear) e esvaziar um campo apaga o planejado dele.

- [x] **7. Lançar e editar gasto**
  Criar `criarGastoAction`, `editarGastoAction`, `components/gastos/formulario-gasto.tsx` e as páginas `gastos/novo` e `gastos/[gastoId]/editar`. Pronto quando:
  - o CA-03 e o CA-04 gravam a taxa, o valor em reais e a data da cotação certos;
  - o CA-05 (domingo) e o CA-08 (validações) funcionam;
  - o CA-09 segue as três situações de edição;
  - o CA-11 mostra "Gasto não encontrado" para outra conta.

- [x] **8. Cotação manual (falha da Frankfurter)**
  Ligar o estado `precisaCotacaoManual` no formulário. Pronto quando: na simulação temporária de falha, o CA-06 funciona (mensagem, campo, aviso e selo "cotação manual"), e a simulação é desfeita.

- [x] **9. Lista de gastos e apagar gasto**
  Criar `components/gastos/lista-gastos.tsx`, `apagar-gasto.tsx`, `gasto-nao-encontrado.tsx` e `app/viagens/[id]/gastos/page.tsx`. Pronto quando: a lista mostra os estados da spec, e o CA-10 (cancelar e confirmar) funciona.

- [x] **10. Cores dos gráficos**
  Definir `components/painel/cores.ts` e rodar o validador de paleta (claro, sobre o fundo branco). Pronto quando: azul (planejado), laranja (real) e a cor neutra do câmbio passam no validador, ou são trocadas pelo passo mais próximo que passe.

- [x] **11. Painel: cartões, alertas e gráficos de gastos**
  Criar `components/painel/bloco-painel.tsx`, `grafico-planejado-real.tsx`, `grafico-acumulado.tsx` e `tabela-painel.tsx`, e incluir o painel na página da viagem, entre o cabeçalho e o clima. Pronto quando: o CA-12, o CA-13 e o CA-14 aparecem certos, e o estado vazio mostra "Lançar primeiro gasto".

- [x] **12. Painel: cotação de hoje e câmbio de 90 dias**
  Criar `components/painel/cartao-cotacao.tsx`, `bloco-cambio.tsx` e `grafico-cambio.tsx`, cada um no próprio `<Suspense>`, e alterar `components/creditos-fontes.tsx`. Pronto quando:
  - o CA-15, o CA-19 e o CA-22 aparecem certos;
  - numa viagem em BRL, nem o cartão nem o gráfico aparecem;
  - na simulação de falha, o CA-16 mostra o erro só nesses dois blocos (simulação desfeita em seguida).

- [x] **13. Viagem de exemplo**
  Criar `lib/exemplo/viagem-exemplo.ts`, `lib/exemplo/actions.ts`, o botão e o selo em `lista-viagens.tsx` e o selo no cabeçalho da viagem. Pronto quando:
  - o CA-17 funciona numa conta nova (Buenos Aires de hoje − 3 a hoje + 3, 10 gastos, alerta em Comida, três gráficos preenchidos);
  - apagar o exemplo faz o botão voltar;
  - na simulação de falha, o CA-18 não deixa nada gravado (simulação desfeita em seguida).

- [x] **14. Build e testes dos critérios de aceite (CA-01 a CA-22)**
  Rodar `npm.cmd run lint` e `npm.cmd run build` sem erros, registrar o resultado de cada critério na spec e entregar o roteiro de teste de cada um, incluindo o que acontece quando a Frankfurter falha. Pronto quando: os 22 critérios estiverem com resultado na spec.

- [x] **15. Encerramento**
  Apagar `.tmp/`, registrar o histórico (regra 06), atualizar o "Estado atual" do `AGENTS.md` e mostrar o resumo do commit. Esperar "autorizo o commit".
