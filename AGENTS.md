<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# AGENTS.md — Viajou!

Você é o agente de código do Viajou!, um app web para quem viaja em grupo com orçamento curto: mostra o clima do destino, converte a moeda para reais e acompanha se o dinheiro vai dar.
Trabalhamos com desenvolvimento guiado por especificação (SDD): os documentos mandam, o código obedece.

O bloco em inglês no início deste arquivo foi gerado pelo Next.js e vale junto com tudo o que está aqui: antes de escrever código, leia o guia correspondente em node_modules/next/dist/docs/. Não traduza nem altere esse bloco.

## Idioma
- Converse comigo e escreva todos os documentos (specs, planos, tarefas, ADRs, histórico) em português do Brasil, mesmo que partes deste arquivo, da documentação ou dos erros estejam em inglês.
- Textos que o usuário vê no app: português do Brasil. Código, nomes de pacotes e comandos podem ficar em inglês; tabelas e colunas do banco seguem a regra 02.

## Ao começar qualquer conversa, leia nesta ordem
1. Todas as regras de .agents/rules/ (01 a 09). São obrigatórias.
2. O arquivo mais recente de docs/historico/, se existir.
3. docs/briefing.md e docs/briefing-02.md — o pedido da cliente e as restrições do projeto (fase 1 e fase 2).
4. docs/visao.md e docs/adr/, se existirem.
5. docs/specs/ — cada spec e o seu status.
6. docs/modelo-dados.md, se existir.

## Como trabalhar
- Siga o ciclo da regra 01. Nunca pule etapas e nunca faça mais do que a minha mensagem pediu.
- Specs, planos e implementação: sempre no modo Planning. O modo Fast é só para tarefas pequenas que eu pedir.
- Se algo estiver ambíguo ou faltando, pergunte. Não invente regras de negócio, campos, endpoints ou parâmetros.
- Explique cada comando antes de rodar e espere a minha aprovação.
- No Windows, se o PowerShell bloquear npm ou npx, use npm.cmd e npx.cmd.
- Arquivos temporários só em .tmp/, nunca na raiz. Apague-os ao fim da tarefa.
- Só diga que terminou depois de rodar npm run build sem erros e de dizer como testar cada critério de aceite.

## Estado atual
Fase 2: specs 001 a 004 implementadas. Atualize esta seção ao fim de cada spec implementada.
- Visão e ADRs 0001–0003 aprovados (14/12/2026). ADR 0001 v2 (inclui a LangChain) e ADR 0004 (Groq `openai/gpt-oss-20b` como provedor inicial, Gemini `gemini-3.5-flash-lite` como plano de saída) aprovados em 18/12/2026.
- Spec 001 (contas e dados): implementada e testada em 18/12/2026 (CA-01 a CA-07 OK). Banco com perfis, viagens, orcamentos_categoria e gastos, todos com RLS.
- Spec 002 (destino e clima): implementada em 18/12/2026. Migration 20261218163746 (orcamento_total_brl e destino_regiao em viagens). Criar, editar e apagar viagem; Minhas viagens com "Viagens passadas"; clima (previsão ou histórico do ano anterior) com gráficos Recharts; feriados nacionais para destinos no Brasil. CA-01 a CA-20 registrados na spec (alguns aguardam conferência no navegador).
- Spec 003 (gastos, câmbio e painel): implementada em 18/12/2026 (spec v0.5). Migration 20261218172315 (viagens.exemplo; gastos.data_cotacao; descrição até 80). Orçamento por categoria; lançar, editar e apagar gasto com conversão pela Frankfurter v2 (cotação da data, guardada) e cotação manual em falha; painel com cartões, alertas e 3 gráficos; viagem de exemplo. CA-01 a CA-22 registrados na spec (CA-10 e CA-14 aguardam conferência no navegador).
- Pendente: proposta de incluir a Bulgária na zona do euro (spec 002 v0.4), se aprovada.
- Commit das specs 001, 002 e 003 feito em 18/12/2026 (branch master, sem remoto).
- Spec 004 (roteiro e mala com IA) v0.4 implementada em 18/12/2026. Migration 20261218235724 aplicada. Resultados e testes dos CA-01 a CA-24 na spec. Pendente a avaliação qualitativa do CA-04 em amostra com dois dias chuvosos e dois secos.
- Próxima: definir com a usuária.
