# Plano de implementação da spec 004 — Roteiro e mala com IA

**Referência** · [Spec 004 v0.4](./004-roteiro-e-mala-com-ia.md), aprovada em 18/12/2026 pela usuária.

**Atualização aprovada.** A revisão 0.4 resolve as perguntas da seção 1 e prevalece sobre as propostas originais. Clima parcial impede a geração. Atividades fora do período aparecem separadamente. A migration inclui também `viagens.geracao_ia_ate` para reserva de dois minutos. O prazo de 60 s é compartilhado. Limite de três chamadas reais durante o desenvolvimento.

**Etapa** · Planejamento. [Tarefas da spec 004](./004-roteiro-e-mala-com-ia-tarefas.md) pendentes.

**Base** · [Spec 002](./002-destino-e-clima.md), [modelo de dados](../modelo-dados.md), [ADR 0001 v2](../adr/0001-stack.md), [ADR 0003](../adr/0003-login-e-dados-por-usuario.md), [ADR 0004](../adr/0004-provedor-e-modelo-de-ia.md) e [regras 01 a 09](../../.agents/rules/).

A viajante poderá gerar o roteiro e a mala juntos, editar cada sugestão e gerar novamente sem perder o que escreveu. A página continuará utilizável sem IA. Este plano não inclui compartilhamento, publicação ou alterações nas demais specs.

## 1. Decisões que orientam o trabalho

### O que a usuária já definiu

- Gerar somente por ação explícita. Aceitar viagens de qualquer duração e qualquer número de gerações por dia, respeitando os limites do provedor. A [regra 08 vigente](../../.agents/rules/08-ia.md) já incorpora a decisão 20 e supera a observação antiga da RN-24.
- Salvar de um a cinco interesses e um estilo na viagem quando a usuária confirmar a geração. Conservar essa escolha mesmo se o clima ou a IA falhar. Cancelar mantém tudo como estava.
- Regerar preserva as atividades passadas e tudo que a usuária criou ou editou. Marcar a mala preserva a origem. A exclusão geral confirmada abrange **todas** as sugestões da IA daquela viagem, inclusive de dias anteriores (RN-22 e RN-33).
- Tentar uma segunda vez somente se a resposta for inválida. Aplicar a mesma regra quando a resposta vier cortada em uma viagem longa. Manter os itens anteriores em qualquer falha.

### O que ainda é proposta técnica

A spec registra as decisões de produto e mantém recomendações técnicas em aberto. Os números abaixo remetem às perguntas da v0.3. Confirmar os pontos pendentes antes das tarefas que dependem deles. Se uma escolha mudar o contrato aprovado, seguir a revisão e a nova aprovação previstas na [regra 01](../../.agents/rules/01-ciclo-sdd.md).

| Pergunta | Recomendação ou situação | Motivo |
| --- | --- | --- |
| 6 | Classificar como chuvoso a partir de 50% na previsão ou 2 mm no histórico. | Os limites são verificáveis nas duas unidades. |
| 7, 8, 14 e 15 | Seguir as RN-01, 03, 04, 07, 14 e 24. | A spec já define o período, a falha de clima, a repetição e a ausência de cota diária própria. |
| 9 e 17 | Validar a saída estruturada, a contagem de tokens e os limites do plano gratuito. Dimensionar a saída pelos dias e reduzir o raciocínio quando disponível. | O teste de conexão mencionado no ADR 0004 não confirma essas capacidades. |
| 10 | Usar uma reserva exclusiva por viagem que expire se o processo cair. Escolher o mecanismo antes de desenhar a migration. | Um botão desativado não impede pedidos de duas abas. A lista de resultados da v0.3 não inclui `em_andamento`. |
| 11 | Usar funções transacionais no banco para substituir e apagar sugestões. | Uma falha na mala deve desfazer também a troca de atividades. |
| 12 | Usar roupas, higiene, documentos, eletrônicos e outros. | Manter a mesma lista na tela, no esquema e no banco. |
| 13 | Conservar o prompt aprovado, que já pede uma atividade por período. A faixa de 12 a 25 itens de mala é uma proposta. | A RN-12 não autoriza rejeitar uma resposta por essa faixa. Alterar o prompt exige revisão da spec. |
| 16 | Colocar a seção depois do clima com atalho no topo. | Facilitar a consulta ao clima de cada dia no celular. |
| 18 | Usar uma Server Action com formulário e estado de envio. | Reaproveitar o fluxo dos formulários existentes e validar o acesso no servidor. |

### Pontos de produto a esclarecer antes de implementar os casos afetados

1. **Clima parcial.** Se um dia vier sem máxima, mínima ou chuva, tratar o clima como indisponível pela RN-07 ou permitir a geração indicando a ausência desse dado? A segunda opção altera a mensagem enviada à IA.
2. **Mudança nas datas da viagem.** Se uma atividade salva ficar fora do novo período, como a viajante deve encontrá-la? As opções incluem exibi-la separadamente ou pedir que a viajante ajuste a data. A spec não autoriza a exclusão automática.

## 2. Arquivos e responsabilidades

**Ajustes da implementação.** Os formulários de atividade e mala usam caixas de diálogo em `components/roteiro/editor.tsx`, na própria viagem, com as ações no servidor. Isso mantém o dia em contexto e dispensa as quatro rotas de formulário propostas. A apresentação está em `roteiro.tsx`, `geracao.tsx` e `bloco-roteiro.tsx`. A classificação de chuva está em `clima-do-dia.ts`. O fluxo testável está em `lib/roteiro/fluxo.ts`. O Next carrega as dependências de IA pelo Node para resolver a dependência opcional de WebSocket. O build confirmou `maxDuration` de 120 s na página.

Os caminhos novos são propostas de organização. As funções, o esquema da resposta e os textos devem respeitar a v0.3, inclusive a seção “Texto das instruções para a IA”.

| Arquivo ou grupo | Mudança prevista |
| --- | --- |
| `lib/ia/modelo.ts` | Adaptar a fábrica única da LangChain. Aplicar o limite de saída medido, o prazo da RN-28 e o controle das repetições. |
| `lib/ia/prompt.ts`, `lib/ia/esquema.ts`, `lib/ia/gerar.ts`, `lib/ia/erros.ts` | Criar o prompt e a mensagem, o esquema Zod, a chamada estruturada e a tradução das falhas. Restringir ao servidor. Permitir um modelo simulado nos testes. |
| `lib/roteiro/constantes.ts`, `tipos.ts`, `dias.ts`, `chuva.ts`, `validacao.ts` | Centralizar listas, tipos, datas, classificação da chuva, limpeza da resposta e validação dos formulários. |
| `lib/roteiro/clima-do-dia.ts` | Reutilizar no servidor os módulos de clima e as regras de calendário da spec 002. |
| `lib/viagens/tipos.ts` e `lib/viagens/consultas.ts` | Ler interesses e estilo opcionais, inclusive em viagens antigas e de exemplo. |
| `lib/roteiro/consultas.ts`, `uso.ts` e `actions.ts` | Ler itens da própria viagem, coordenar exclusividade e registro por tentativa, gerar, criar, editar, marcar e apagar. |
| `app/viagens/[id]/page.tsx` | Integrar a seção em `Suspense` próprio, com atalho e estado de carregamento. |
| `app/viagens/[id]/roteiro/nova/page.tsx` e `roteiro/[itemId]/editar/page.tsx` | Formulários de atividade dentro da viagem. Validar data e período no servidor. |
| `app/viagens/[id]/mala/novo/page.tsx` e `mala/[itemId]/editar/page.tsx` | Formulários de item da mala dentro da viagem. |
| `components/roteiro/bloco-roteiro.tsx`, `cartao-dia.tsx`, `lista-mala.tsx` e `selo-ia.tsx` | Exibir dias e períodos, clima em texto, origens, categorias, marcações e contador. Manter os créditos de clima e mostrar o aviso da IA na seção. |
| `components/roteiro/caixa-gerar.tsx`, `confirmar-gerar-de-novo.tsx`, `apagar-item.tsx` e `apagar-sugestoes-ia.tsx` | Implementar os avisos, o envio, o cancelamento e as confirmações das RN-06, 17, 21 e 33. |
| `components/roteiro/formulario-atividade.tsx` e `formulario-item-mala.tsx` | Mostrar erros junto aos campos, estado “Salvando…” e preservar o preenchimento após falha. |
| `supabase/migrations/<timestamp>_roteiro_mala_e_uso_da_ia.sql` e `docs/modelo-dados.md` | Criar a migration na implementação. Atualizar o modelo de dados somente após aplicá-la. |
| `.env.example` | Completar apenas os nomes ausentes, se houver. |
| Spec 004, `AGENTS.md` e `docs/historico/` | Ao fim da implementação, registrar evidências dos critérios, atualizar “Estado atual” e documentar a sessão. |

## 3. Banco e controle de acesso

Planejar uma migration segundo a [regra 02](../../.agents/rules/02-banco.md). Usar os campos, tipos e restrições da seção “Dados” da spec como referência. Não alterar migrations aplicadas.

| Objeto | Resultado esperado |
| --- | --- |
| `viagens` | Acrescentar `interesses text[]` e `estilo text` opcionais, com verificações das listas e quantidades da RN-05. Os formulários de viagem continuam independentes. |
| `roteiro_itens` | Atividades com data, período, título, descrição opcional, origem e datas de controle. Admitir várias atividades por período. |
| `mala_itens` | Nome, categoria, origem, marcação inicialmente falsa e datas de controle. |
| `geracoes_ia` | Uma linha por chamada efetiva com provedor, modelo, tentativa, resultado, tokens de entrada e saída quando informados e horário. Usar apenas os resultados da spec. Não armazenar a conversa. |

- Nas três tabelas, aplicar a chave primária e o vínculo obrigatório de `user_id` com `auth.users`, valor padrão `auth.uid()` e exclusão em cascata. Indexar as referências usadas nas consultas. Aplicar RLS para as quatro operações, privilégios apenas para `authenticated` e validação de propriedade da viagem vinculada. Testar também vínculos entre contas diferentes.
- Excluir roteiro e mala em cascata com a viagem. Em `geracoes_ia`, usar `on delete set null` para manter a medição de custo sem a viagem. Os registros próprios sujeitos a edição pela RLS servem para estimativa de uso.
- Propor `substituir_sugestoes_ia` e `apagar_sugestoes_ia` com `security invoker`, nomes qualificados, caminho de busca restrito e execução apenas por `authenticated`. Revalidar propriedade e escopo antes de alterar dados. Na substituição, trocar atividades da IA apenas no intervalo gerado e toda a mala da IA. Na exclusão geral, remover todas as sugestões da viagem. Testar reversão completa em falha.
- **Reserva de geração.** A reserva precisa cobrir as duas tentativas e a gravação final. Separar esse controle da contagem de chamadas para evitar uso fictício quando o clima falhar. Prever liberação em qualquer saída e recuperação após queda. Se a solução exigir novo campo, tabela ou valor de resultado, revisar a spec antes de criar a migration.

## 4. Fluxo da geração

1. **Abrir a página.** Conferir sessão e viagem no servidor. Exibir dados salvos, mesmo que o clima esteja indisponível. Criar, abrir, recarregar ou editar a viagem jamais aciona o modelo. Se a viagem terminou no fuso de destino, bloquear apenas a geração.
2. **Confirmar.** Exibir o aviso da RN-06 e as preferências salvas. Quando houver sugestão da IA, incluir a confirmação da RN-21 antes de enviar. Cancelar em qualquer etapa não altera dados nem registra uso.
3. **Autorizar e validar.** Em cada ação, verificar sessão, titularidade da viagem e vínculo do item. Desconsiderar identidade, origem e clima enviados pelo navegador. Validar as opções fixas e o período. Recusar pedido simultâneo da mesma viagem pela RN-29. Guardar as preferências confirmadas antes de buscar clima.
4. **Preparar os dias.** Usar do maior entre início e hoje no destino até o fim, inclusive. Reutilizar a fonte única da spec 002, com previsão até hoje + 15 ou histórico para todo o intervalo. Mapear 29/02 para 28/02 do ano de referência quando necessário, mantendo as datas da viagem na mensagem. Respeitar o limite de 8 s e o cache de 1 h para previsão e 1 dia para histórico. Falha de clima encerra o fluxo sem chamada ao modelo.
5. **Montar a mensagem.** Selecionar explicitamente os campos permitidos pela RN-05. Conferir o texto integral contra o modelo da spec e identificar previsão em % ou referência histórica em mm. Nunca encaminhar o objeto completo da viagem.
6. **Gerar e medir.** Usar a saída estruturada com Zod e obter a mensagem original apenas em memória para ler a contagem. Registrar cada tentativa separadamente, inclusive falhas. Tokens ausentes ficam nulos. Desabilitar repetições automáticas que possam ultrapassar a RN-14. Proponho compartilhar os 60 s da RN-28 entre as tentativas para respeitar a espera anunciada. Confirmar essa interpretação antes de implementar o controle do prazo. Verificar a duração da função com o guia instalado do Next e o build. Não depender de um valor de configuração ainda não validado.
7. **Validar antes de substituir.** Conferir formato, períodos, textos e categorias. Remover espaços nas pontas, descartar somente as atividades fora do intervalo e deduplicar a mala por nome sem distinguir acentos ou caixa. Se alguma lista ficar vazia ou o formato for inválido, permitir uma única nova tentativa. Em 401, 404, 429 ou demora, encerrar sem repetir. Traduzir erros conforme a RN-27, respeitando `retry-after` quando informado.
8. **Salvar e atualizar.** Aplicar a troca transacional somente com resposta válida. Preservar itens anteriores em falha, mostrar a mensagem da spec e oferecer “Tentar de novo”. Liberar a reserva e atualizar a página da viagem. A contagem de uso e as preferências confirmadas são independentes da troca de sugestões.

### Edição e apresentação

Cada cartão traz data, dia da semana, clima em texto e os três períodos. Cada item da IA tem o selo “Sugestão da IA”. Mostrar o aviso para conferir horários e preços. Agrupar a mala por categoria e atualizar “N de M itens na mala” a cada marcação persistida.

Validar atividades em qualquer data da viagem, com título de 1 a 80 caracteres e descrição opcional de até 200. Validar o nome da mala de 1 a 60 e sua categoria. Somente uma alteração efetiva dos campos de conteúdo muda a origem para `usuaria`. Marcar, desmarcar e salvar sem mudanças preservam a origem. Confirmar exclusões e conferir os quatro estados da tela a partir de 360 px, com botões de pelo menos 44 px.

## 5. Pacotes, configuração e comandos futuros

Conferência de 18/12/2026 · O Next instalado orienta definir a duração na página e autenticar cada ação. As integrações instaladas oferecem saída estruturada. Validar a contagem de tokens e o formato no provedor configurado antes de depender deles.

O `package.json` já declara `@langchain/core`, `@langchain/google`, `@langchain/groq`, `zod` e `server-only`. Nenhuma instalação está prevista. Antes de escrever código, conferir a documentação JavaScript atual da LangChain e os guias instalados em `node_modules/next/dist/docs/` referentes a formulários, Server Actions, autorização, cache e duração de execução.

Usar somente `IA_PROVEDOR` e `IA_MODELO` como configuração e `IA_API_KEY` como segredo. A usuária gerencia o `.env.local`. Não há previsão de nova variável. A chave da IA fica apenas no servidor e o projeto não usa chave de serviço. O [ADR 0004](../adr/0004-provedor-e-modelo-de-ia.md) define Groq como inicial condicionado ao teste e Gemini como alternativa manual. A publicação e o cadastro na Vercel ficam para a spec correspondente.

Os comandos abaixo pertencem à **implementação futura**. Explicar e obter aprovação antes de executar cada comando, conforme o `AGENTS.md`.

| Comando planejado | Finalidade e momento |
| --- | --- |
| `node .tmp/<teste>.mjs` | Testar com dados sintéticos, clima simulado e resposta salva. Não consumir cota nos testes repetidos. |
| `node --env-file=.env.local .tmp/teste-ia-estruturada.mjs` | Com autorização para as chamadas reais, verificar os pontos do ADR pelo módulo único de IA. Exibir apenas métricas e resultado da validação. |
| `npx.cmd supabase migration new roteiro_mala_e_uso_da_ia` | Criar a migration depois de definir o mecanismo de exclusividade e validar o contrato. |
| `npx.cmd supabase db push --dry-run` | Conferir as migrations pendentes e comparar com o resumo apresentado à usuária. |
| `npx.cmd supabase db push` | Aplicar somente após **“aprovo a migration”**, com o destino e a lista de migrations conferidos. Parar se houver alteração alheia ao plano. |
| `npm.cmd run dev` | Testar no navegador se ainda não houver servidor local em execução. |
| `npm.cmd run lint` e `npm.cmd run build` | Conferir a implementação, registrar o resultado e exigir build sem erros antes de concluir. |

Manter os arquivos temporários exclusivamente em `.tmp/` e remover ao fim apenas os criados para a tarefa. Não incluir commit, push ou publicação nessa sequência.

## 6. Riscos e evidências esperadas

Teste real via configuração do Next em 18/12/2026 · 2 chamadas com dados fictícios. Quatro dias retornaram 12 atividades e 14 itens (858 tokens de entrada, 742 de saída). Quatorze dias retornaram 42 atividades e 24 itens (1.098 de entrada, 1.995 de saída). Ambas passaram na validação estruturada. Estimativa com margem de 1.024 + 256 tokens por dia, limitada ao teto do ADR 0004. Cotas específicas do painel e provedor alternativo não verificados.

| Risco | Como reduzir e verificar |
| --- | --- |
| Groq não entregar saída estruturada ou tokens | Fazer teste curto com dados fictícios. Se falhar, seguir a revisão dos ADRs 0001 e 0004 e validar a alternativa manual. Não trocar automaticamente de provedor nem dispensar Zod. |
| Viagem longa exceder a saída disponível ou o prazo | Medir o consumo por duração, respeitar o teto confirmado e testar a resposta truncada. Não impor um máximo de dias. |
| Erro ou concorrência destruir edições | Simular dois pedidos independentes e falha entre as gravações. Comparar roteiro e mala antes e depois. |
| Contar uma reserva como uso ou perder a primeira tentativa | Comparar chamadas interceptadas e registros de uso em casos de zero, uma e duas chamadas, com e sem tokens. |
| Vazamento de dados ou chave | Usar dados fictícios identificáveis nos testes. Conferir mensagem, respostas, arquivos públicos e logs sem imprimir segredos. Não registrar erros brutos. |
| Sugestão inadequada à chuva | Testar os rótulos de forma determinística e avaliar as atividades por leitura no CA-04. |
| Alterações em outra conta | Testar acesso por página, ação, função do banco e RLS com duas contas e sem sessão. |

## 7. Roteiro de verificação dos 24 critérios

Cada teste abaixo será executado durante a implementação. A numeração remete à [lista de tarefas](./004-roteiro-e-mala-com-ia-tarefas.md). Usar respostas simuladas por padrão. Indicar no relatório quais verificações dependeram de chamada real ou de leitura humana.

| Critério | Tarefas | Como testar e resultado esperado |
| --- | --- | --- |
| CA-01 | 17, 18 | Criar, abrir, recarregar e editar a viagem. O número de chamadas e de registros permanece igual. |
| CA-02 | 16, 18, 19 | Gerar quatro dias em Buenos Aires a partir de hoje + 3. Conferir espera, quatro cartões de três períodos, selos, mala agrupada desmarcada e um registro de uso. |
| CA-03 | 6, 7 | Gerar seis dias a partir de hoje + 40. Conferir na mensagem a referência do ano passado, datas da viagem e mm, sem probabilidade. |
| CA-04 | 6, 7, 26 | Usar dois dias chuvosos e dois secos. Conferir limites e rótulos e ler se predominam locais fechados nos dias chuvosos. |
| CA-05 | 7, 18 | Conferir o aviso e comparar a mensagem inteira com os campos permitidos. Excluir dados pessoais, financeiros, nome da viagem e coordenadas. |
| CA-06 | 8 | Injetar data externa, nomes repetidos com acentos e espaços. Conferir descarte seletivo e limpeza. |
| CA-07 | 10, 15, 25 | Simular duas respostas inválidas. Conferir a mensagem, as tentativas 1 e 2 e a preservação dos itens. |
| CA-08 | 20 | Editar título, cancelar e confirmar exclusão, acrescentar à noite e recarregar. Conferir mudanças e origem. |
| CA-09 | 21 | Marcar cinco de vinte itens, acrescentar um e recarregar. Conferir “5 de 21 itens na mala” e o item próprio sem selo. |
| CA-10 | 22 | Cancelar e depois confirmar a regeneração. Só a confirmação registra uso. Preservar itens próprios e desmarcar os novos da IA. |
| CA-11 | 13, 22, 25 | Simular falha de gravação, demora, 429 e formato inválido. Comparar os itens e as marcações antes e depois. |
| CA-12 | 16, 18 | Simular seis gerações no mesmo dia. A sexta funciona, sem contador de cota e com uma linha por chamada. |
| CA-13 | 9, 25 | Simular 429 com e sem espera, 401, 404 e demora. Conferir mensagens da RN-27 e ausência de segredo. |
| CA-14 | 10, 15 | Comparar tentativas e linhas em sucessos e falhas. Conferir metadados, tokens nulos quando ausentes e ausência de textos. |
| CA-15 | 6, 16 | Simular falha e espera superior a 8 s no clima. Conferir aviso e zero chamadas e registros de IA. |
| CA-16 | 5, 17, 22 | Gerar em viagem em curso e conferir dias passados intactos. Na terminada, testar bloqueio de geração e edição disponível. |
| CA-17 | 12, 14, 23 | Tentar ler e alterar dados de outra conta e gerar sem sessão. Conferir recusa, zero chamadas e ausência de segredos no navegador. |
| CA-18 | 15, 18 | Enviar pedidos simultâneos para a mesma viagem em sessões independentes da dona. Conferir uma execução e o aviso da RN-29. |
| CA-19 | 24 | Apagar a viagem de teste. Conferir exclusão de roteiro e mala e manutenção do uso com vínculo nulo. |
| CA-20 | 26 | Percorrer vazio, carregamento, erro e sucesso a 360 px. Medir botões, contraste e cortes de conteúdo. |
| CA-21 | 16, 18 | Testar zero, um, cinco e seis interesses e estilo obrigatório. Salvar três e Cultural, reabrir após sucesso e falha e conferir cancelamento. |
| CA-22 | 8, 10, 25 | Testar 30 dias com resposta completa e com duas respostas cortadas. Conferir sucesso ou erro de formato sem substituição. |
| CA-23 | 20, 21, 22 | Editar atividade e item da IA, somente marcar outro e gerar novamente. Os editados perdem o selo e permanecem. |
| CA-24 | 22 | Cancelar e confirmar a exclusão geral. Conferir que só as sugestões da IA somem e o uso permanece igual. |
