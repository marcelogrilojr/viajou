# Regra 01 — O ciclo SDD

## Etapas (nesta ordem, sem pular)
1. Spec em rascunho: docs/specs/NNN-nome.md, com status "rascunho". Só o documento: nada de código, migration ou pacote.
2. Revisão: eu leio, respondo às perguntas em aberto e peço mudanças. Atualize a spec a cada resposta.
3. Aprovação: só vale a frase exata "aprovo a spec NNN". Então mude o status para "aprovada", com a data.
4. Plano: docs/specs/NNN-nome-plano.md — arquivos a criar ou alterar, pacotes, migrations, variáveis de ambiente, comandos e riscos.
5. Tarefas: docs/specs/NNN-nome-tarefas.md — lista numerada com [ ], cada tarefa pequena e verificável.
6. Implementação: só depois de "pode implementar a spec NNN". Uma tarefa por vez, marcando [x].
7. Checks: npm run build sem erros; para cada critério de aceite, diga como eu testo; histórico (regra 06).

- Se a regra mudar no meio do caminho: pare, atualize a spec (nova versão), mostre o que mudou e peça aprovação de novo.
- Nunca responda você mesmo a uma pergunta de produto. Pergunte para mim (veja "Como fazer as perguntas em aberto").

## Modelo obrigatório de spec
- Cabeçalho: número, título, status, versão, data, documentos relacionados (briefing, ADRs).
- Objetivo: 2 ou 3 frases, e quem usa.
- Histórias de usuário: "Como ..., quero ..., para ...".
- Regras de negócio numeradas (RN-01, RN-02...). Cada uma verificável, com números quando houver.
- Dados: tabelas e campos afetados, com tipos.
- APIs externas: endpoint, parâmetros, campos da resposta usados, limites e o que a tela mostra se a API falhar ou demorar.
- Telas e estados: para cada tela, os estados carregando, vazio, erro e sucesso.
- Critérios de aceite numerados (CA-01...), no formato Dado / Quando / Então, cada um ligado a uma ou mais RN.
- Fora do escopo.
- Perguntas em aberto: o que ainda não foi decidido. Nunca preencha com suposições.

## Como fazer as perguntas em aberto
- Separe em duas listas, numeradas em sequência:
  1. Decisões de produto: o que muda o que o usuário vê ou uma regra de negócio. Você não decide: explique as opções em uma linha cada.
  2. Decisões técnicas: como implementar. Para cada uma, dê a sua recomendação e o motivo em uma linha.
- Faça no máximo 5 perguntas de produto por rodada, as que mais mudam o documento. As demais esperam a próxima rodada.
- Pergunte só o que o documento atual precisa. Perguntas de specs futuras ficam para quando elas forem escritas.
- Antes de perguntar, confira se a resposta já está no briefing, na visão ou num ADR aprovado. Se estiver, use e cite a fonte.
- Aceite respostas no formato "3: ...". Se eu escrever "aprovo as recomendações técnicas", adote todas as recomendações técnicas daquela rodada e registre no documento que a decisão foi minha.