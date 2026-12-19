# Tarefas da spec 004 — Roteiro e mala com IA

[Spec 004 v0.4 aprovada em 18/12/2026](./004-roteiro-e-mala-com-ia.md) · [Plano e roteiro de testes](./004-roteiro-e-mala-com-ia-plano.md)

**Estado atual** · Implementação autorizada em 18/12/2026. A tarefa 11 inclui a terceira coluna de reserva aprovada na v0.4. Aplicar a migration somente com aprovação específica. Executar uma tarefa por vez.

## Preparação e validação técnica

- [x] **01. Conferir o contrato.** Revisar a seção 1 do plano com a usuária. Registrar as decisões pendentes sobre clima parcial, alteração de datas, categorias, limites de chuva, quantidades, posição da seção e reserva por viagem. Verificar que nenhuma proposta entrou como regra aprovada. Se o contrato mudar, versionar a spec e aguardar nova aprovação.
- [x] **02. Conferir o ambiente e os guias.** Ler os guias do Next instalado e a documentação JavaScript atual da LangChain. Verificar as dependências declaradas, a integração existente, a duração da ação, a saída estruturada e a contagem de tokens. Conferir os três nomes de IA em `.env.example` sem ler valores do `.env.local`. Registrar compatibilidade e dúvidas.
- [x] **03. Validar o provedor e dimensionar a saída.** Com autorização, executar um teste curto com dados fictícios pelo módulo único, em `.tmp/`. Conferir Zod, acesso à resposta original, tokens, duração e limites do painel. Comparar amostras curtas e longas para propor o limite de saída por duração. Registrar o resultado por provedor, inclusive o que não pôde ser testado. Se a condição do ADR 0004 falhar, revisar a decisão com a usuária antes de depender desse provedor.

## Regras da viagem e integração com IA

- [x] **04. Definir listas e esquema.** Criar as constantes e o esquema Zod da RN-11. Validar o exemplo da spec e recusar data malformada, período desconhecido, categoria inválida e textos além dos limites. Usar os mesmos códigos nos formulários, na validação e no banco.
- [x] **05. Calcular o intervalo.** Implementar `dias.ts` com o fuso do destino. Testar início futuro, viagem em curso, último dia, viagem terminada e virada de data entre fusos. Verificar inclusão das duas pontas e ausência de teto de dias. **CA-16**.
- [x] **06. Obter o clima e classificar a chuva.** Reutilizar a spec 002. Testar hoje + 15 e + 16, histórico de 29/02, limites de chuva abaixo e no limiar, temperatura ou precipitação ausente e demora superior a 8 s. Conferir uma só fonte por intervalo. **CA-03, CA-04, CA-15**.
- [x] **07. Montar o prompt em `lib/ia/`.** Comparar o texto do sistema com o trecho aprovado da spec. Testar a mensagem completa com dados sintéticos distinguíveis. Conferir dias, dia da semana, preferências, rótulos, unidades e ausência dos campos proibidos. **CA-03, CA-04, CA-05**.
- [x] **08. Validar e normalizar.** Com resposta salva, testar limpeza de espaços, datas externas, repetição por acentos e caixa, lista vazia e JSON cortado. Conferir que respostas aproveitáveis preservam os itens válidos. Validar os campos manuais das RN-16 a RN-19 separadamente. **CA-06, CA-22**.
- [x] **09. Traduzir falhas.** Simular 401, 404, 429 com e sem `retry-after`, demora, erro de formato e falha ao salvar. Comparar os textos com a RN-27 e verificar que dados sensíveis e erros brutos não aparecem na tela ou nos logs. **CA-13**.
- [x] **10. Orquestrar as chamadas.** Adaptar `lib/ia/modelo.ts` e criar `lib/ia/gerar.ts`. Usar modelo simulado e relógio de teste. Verificar sucesso imediato, inválida seguida de válida, duas inválidas e erro de provedor sem repetição. Conferir o limite de saída, o prazo da RN-28 e a contagem de cada tentativa, inclusive tokens ausentes. **CA-07, CA-14, CA-22**.

## Persistência e segurança

- [x] **11. Preparar a migration e apresentar o resumo.** Criar o arquivo pelo CLI e revisar as duas colunas de viagem, três tabelas, chaves, restrições, índices, permissões, RLS e operações transacionais da seção 3 do plano. Conferir a solução aprovada para a reserva. Explicar o que muda, quem pode acessar e o que ocorre ao apagar uma viagem. **Parar antes da aplicação e aguardar “aprovo a migration”.**
- [x] **12. Aplicar e conferir a migration aprovada.** Conferir o destino e a simulação antes do envio. Aplicar somente o conteúdo aprovado e atualizar `docs/modelo-dados.md`. Verificar as quatro operações de RLS nas três tabelas com duas contas, inclusive tentativa de vincular item a viagem alheia, e recusa de acesso anônimo. **CA-17**.
- [x] **13. Verificar as transações.** Com dados de teste, provocar falha ao inserir a mala depois de iniciar a troca de atividades. Comparar os itens anteriores com o estado final. Testar a substituição por intervalo e a exclusão geral isoladamente. **CA-11**.
- [x] **14. Integrar tipos e consultas.** Ler as preferências opcionais, atividades e mala. Testar viagem antiga, exemplo, identificador inválido, item de outra viagem e item de outra conta. Nenhuma consulta deve expor itens alheios. **CA-17**.
- [x] **15. Controlar concorrência e medir uso.** Testar dois pedidos simultâneos da mesma viagem, outra viagem independente, falha e recuperação após interrupção. A exclusividade cobre a repetição e a gravação. Comparar zero, uma e duas chamadas às respectivas linhas, sem guardar textos nem contar reservas. **CA-07, CA-14, CA-18**.
- [x] **16. Integrar a ação de geração.** Executar o fluxo da seção 4 do plano com serviços simulados. Testar sessão, propriedade, período, validação das preferências, persistência mesmo em falha, clima indisponível, sucesso e sexta geração. Conferir que o navegador não define identidade, origem ou clima. **CA-02, CA-12, CA-15, CA-21**.

## Página da viagem e edição

- [x] **17. Exibir a seção.** Integrar o bloco da viagem e seu carregamento independente, com estado vazio, acesso aos formulários manuais e leitura do conteúdo salvo quando o clima falhar. Em viagem encerrada, desativar a geração e manter edição. Conferir zero chamadas ao criar, abrir, recarregar e editar a viagem. **CA-01, CA-16**.
- [x] **18. Criar a caixa de geração.** Testar seleções inválidas, aviso de envio, preferências guardadas, cancelamento, espera, botão desativado e erro com nova tentativa. Verificar que não há texto livre ou contador de cota. Testar pedidos independentes em duas abas e conferir a duração da ação no build. **CA-01, CA-02, CA-05, CA-12, CA-18, CA-21**.
- [x] **19. Mostrar as sugestões.** Conferir quatro cartões com manhã, tarde, noite e clima em texto. Testar mala por categoria, contador inicial, selos por origem, créditos e aviso sobre horários e preços. **CA-02**.
- [x] **20. Editar o roteiro.** Implementar ações, páginas e formulário de atividade. Acrescentar mais de uma no mesmo período, editar e apagar com confirmação. Testar cancelamento, data externa à viagem, erro de campo e recarga. Verificar que mudar o conteúdo remove o selo e salvar sem alteração o preserva. **CA-08, CA-23**.
- [x] **21. Editar e marcar a mala.** Implementar ações, páginas e formulário. Criar, editar, cancelar exclusão e apagar. Marcar e desmarcar sem mudar a origem. Recarregar com cinco marcados e um novo em uma lista inicial de vinte. Conferir “5 de 21 itens na mala”. **CA-09, CA-23**.
- [x] **22. Regerar e apagar sugestões.** Exibir os comandos das RN-21 e RN-33 quando existir sugestão da IA. Testar cancelamento, regeneração com sucesso e com falha e exclusão geral. Comparar dias passados, edições, marcações e uso antes e depois de cada operação. **CA-10, CA-11, CA-16, CA-23, CA-24**.

## Verificação e registro

- [x] **23. Conferir o isolamento de ponta a ponta.** Tentar acessar rotas e ações sem sessão e com outra conta, incluindo alterações e exclusões. Conferir recusa sem chamada de IA. Examinar respostas, logs e arquivos públicos com marcadores sintéticos para detectar vazamentos sem exibir chaves. **CA-17**.
- [x] **24. Conferir a exclusão da viagem.** Excluir apenas a viagem preparada para o teste. Conferir que atividades e mala desaparecem, que o uso permanece com `viagem_id` nulo e que outra viagem permanece intacta. **CA-19**.
- [x] **25. Simular falhas na interface.** Usar respostas controladas sem alterar chaves ou endereços reais. Repetir os casos de erro da RN-27, inclusive a viagem de 30 dias com resposta completa e com dois cortes. Conferir mensagens, dados preservados e tentativas registradas. **CA-07, CA-11, CA-13, CA-22**.
- [ ] **26. Conferir clima e celular.** Avaliar por leitura uma amostra autorizada com dois dias chuvosos e dois secos. Conferir os quatro estados, formulários e confirmações a 360 px, contraste, botões de pelo menos 44 px e ausência de cortes. Registrar separadamente a avaliação das sugestões e os testes da tela. **CA-04, CA-20**.
  - [x] Tela, caixa, estados, largura, altura dos botões e rótulos verificados.
  - [ ] CA-04 parcial. Falta ler uma amostra real com dois dias chuvosos e dois secos. As três chamadas permitidas já foram utilizadas.
- [x] **27. Executar as verificações finais.** Rodar `npm.cmd run lint` e `npm.cmd run build`, corrigir falhas e repetir até o build passar. Conferir o [roteiro de testes do plano](./004-roteiro-e-mala-com-ia-plano.md) e registrar na spec o resultado e o modo de reproduzir cada CA-01 a CA-24. Identificar explicitamente qualquer verificação pendente.
- [x] **28. Registrar a entrega.** Atualizar apenas “Estado atual” no `AGENTS.md` ao fim da implementação, escrever o histórico e remover somente os temporários desta tarefa em `.tmp/`. Confirmar que nenhum segredo, dado pessoal ou arquivo gerado acompanha a documentação. Aplicar a regra 07 antes de qualquer operação de publicação.
