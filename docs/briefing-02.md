# Briefing 02 — Viajou! (fase 2)

## Nas palavras da Júlia
"O painel ficou ótimo. Agora eu queria que o app montasse um roteiro para mim, dia por dia, pensando no clima: se chover, museu; se fizer sol, parque. E a lista do que levar na mala, que muda muito se faz 30 graus ou 5."

"Eu quero poder mudar o que não gostei. Se a sugestão for ruim, apago e coloco a minha."

"E quero mandar o roteiro para as meninas pelo WhatsApp, sem que elas precisem criar conta — e sem mostrar quanto eu gastei."

"Ah, e quero usar no celular, de qualquer lugar. Tem que estar na internet."

## Restrições técnicas
- IA pela LangChain (JavaScript), com o provedor configurado por IA_PROVEDOR, IA_MODELO e IA_API_KEY (regra 08). Opções: Google AI Studio (modelos Flash e Flash-Lite) ou Groq. Ambos têm plano gratuito, com limites de requisições e de tokens.
- Documentação: https://docs.langchain.com (versão JavaScript) · https://ai.google.dev/gemini-api/docs/pricing · https://console.groq.com/docs/models · https://console.groq.com/docs/rate-limits · https://groq.com/pricing
- Na fase 2, o custo de IA deve ser zero (plano gratuito), mas cada chamada é medida para estimar o custo se o app crescer (ADR 0004).
- Nenhum dado pessoal vai para a IA.
- Publicação na Vercel (Hobby), ligada a um repositório privado no GitHub.
- Uso não comercial: se o app passar a ganhar dinheiro, os planos gratuitos precisam ser revistos.

## Fora do escopo da fase 2
- Chat com a IA, mapa do roteiro e divisão de gastos entre amigas (ideias para depois).
- App nas lojas de celular.