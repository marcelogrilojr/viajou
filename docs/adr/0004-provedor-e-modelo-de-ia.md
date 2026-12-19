# ADR 0004 — Provedor e modelo de IA (Groq, com Gemini como plano de saída)

**Versão:** 1  
**Status:** Aprovado em 18/12/2026 (os pontos não confirmados e as perguntas em aberto continuam valendo até serem resolvidos)  
**Data:** 18/12/2026  
**Documentos relacionados:** [briefing-02.md](../briefing-02.md), [ADR 0001 v2](0001-stack.md) (LangChain), regras 08 (IA) e 09 (publicação)

> **Como ler os números:** tudo o que vem de página pública dos provedores está marcado com a fonte e foi lido em 18/12/2026. O que **não** consegui confirmar está escrito como "não confirmado". Os limites do plano gratuito dependem do painel de cada provedor e **precisam ser conferidos pela usuária** antes da aprovação.

---

## Contexto

A fase 2 do Viajou! gera, por ação da usuária, um roteiro dia a dia pensando no clima e uma lista de mala ([briefing-02.md](../briefing-02.md)). As restrições que pesam na escolha:

- **Custo zero na fase 2** (plano gratuito), mas **cada chamada é medida** para estimar o custo caso o app cresça.
- **Nenhum dado pessoal vai para a IA** (regra 08): só destino, datas, interesses, estilo e resumo do clima. Mesmo assim, no plano gratuito tratamos tudo o que sai do app como público.
- **Troca fácil de provedor:** toda chamada passa pela LangChain, e o provedor, o modelo e a chave vêm de `IA_PROVEDOR`, `IA_MODELO` e `IA_API_KEY` (regra 08, ADR 0001 v2).
- **Resposta estruturada** (esquema zod igual ao da spec) e **contagem de tokens** devolvida pela LangChain.
- **Publicação na Vercel Hobby:** a função pode durar até 300 s, e a chamada à IA usa um timeout menor (60 s no módulo atual).
- O uso é **não comercial**; se o app passar a ganhar dinheiro, os planos gratuitos precisam ser revistos.

---

## Decisão

1. **Provedor inicial: Groq, modelo `openai/gpt-oss-20b`.**
2. **Plano de saída (fallback manual): Google AI Studio, modelo `gemini-3.5-flash-lite`.** É um substituto preparado, não um failover automático: se o Groq falhar por tempo prolongado, mudar de política ou de preço, troca-se o provedor pelas variáveis de ambiente (ver "Plano de saída").
3. Em ambos os casos, o acesso é só pelo módulo `lib/ia/` com a LangChain; o código do app não conhece o provedor.
4. **Condição para esta decisão valer:** um teste real e curto confirmando que o Groq entrega saída estruturada com zod, e a contagem de tokens, pela LangChain (ponto em aberto do ADR 0001 v2). Se falhar, a decisão se inverte: Gemini inicial e Groq como alternativa.

> Os IDs dos modelos são os que estão no `.env.local` e foram conferidos nas páginas dos provedores (regra 08: nunca inventar ID). `gemini-3.5-flash-lite` consta como "Stable" na página de modelos do Google; `openai/gpt-oss-20b` tem página própria na documentação do Groq.

---

## Comparação

| Critério | **Groq · openai/gpt-oss-20b** (inicial) | **Google · gemini-3.5-flash-lite** (saída) |
|---|---|---|
| Qualidade esperada | *Expectativa, não medida:* modelo aberto de 20 B parâmetros (3,6 B ativos), com raciocínio configurável. Deve bastar para roteiro e mala com formato fixo; pode errar mais em português e em detalhes locais. | *Expectativa, não medida:* modelo "mais rápido e barato" da linha 3.5, de uma família maior. Tende a seguir melhor instruções e idioma, a confirmar em teste. |
| Velocidade | "~1000 tokens/s" informado na página do modelo. | Não informada nas páginas lidas. |
| Contexto / saída máxima | 131.072 / 65.536 tokens | 1.048.576 / 65.536 tokens (sobra para o nosso uso) |
| Saída estruturada | Página do modelo lista "JSON Schema Mode". Uso com `withStructuredOutput` e zod pela LangChain: **não confirmado** (ADR 0001 v2). | Página do modelo marca "Structured outputs" como suportado; a doc da LangChain mostra `withStructuredOutput` com zod. |
| Limites do plano gratuito | **Não confirmado.** A página de limites mostra para este modelo RPM 10, RPD 100, TPM 8 K e TPD 200 K, mas diz que são os limites do plano *Developer*; os do *Free* não apareceram. Ver painel do Groq. | **Não confirmado.** A página de limites não traz este modelo e manda consultar o AI Studio. |
| Preço no plano pago (US$ por 1 milhão de tokens) | Entrada 0,17 · saída 0,36 (entrada em cache 0,09). A página não diz de qual plano. | Entrada 0,30 · saída 2,50, **incluindo tokens de raciocínio** (nível Standard). Batch/Flex: 0,15 e 1,25. |
| Uso dos dados no plano gratuito | **Não encontrado** nas páginas lidas (há página própria, `/docs/your-data`, não lida). Tratar como público. | Plano gratuito: conteúdo **usado para melhorar os produtos**. Plano pago: **não usado**. |
| Raciocínio (afeta tokens e custo) | Configurável (níveis baixo, médio, alto); o nome exato do parâmetro **não confirmado**. | Tokens de raciocínio contam como saída (cobrados a 2,50). Há `thinkingLevel`/`reasoningEffort` no pacote `@langchain/google`. |

**Fontes:** [Groq: limites](https://console.groq.com/docs/rate-limits) · [Groq: página do modelo](https://console.groq.com/docs/model/openai/gpt-oss-20b) · [Google: modelos](https://aistudio.google.com/docs/models) · [Google: preços](https://aistudio.google.com/docs/pricing) · [Google: limites](https://aistudio.google.com/docs/rate-limits).

**Dado medido por nós (teste de conexão, 18/12/2026):** uma pergunta de uma frase gastou **86 tokens de entrada e 77 de saída**. É muito para tão pouco texto e sugere que os tokens de raciocínio entram na contagem; vale reduzir o raciocínio onde o provedor permitir (regra 08). Não sabemos qual dos dois provedores respondeu naquele teste.

---

## Estimativa de custo (se saísse do plano gratuito)

**Hipótese (a medir):** cada geração (roteiro + mala) usa **1.500 tokens de entrada** e **4.000 de saída**, já contando o raciocínio. É uma suposição minha, não uma medição; deve ser substituída pela média real registrada na tabela de uso. Cenário pedido: **3 gerações por usuário por mês**.

**Custo por geração**
- Groq: 1.500 × 0,17 / 1.000.000 = US$ 0,000255 (entrada) + 4.000 × 0,36 / 1.000.000 = US$ 0,00144 (saída) = **US$ 0,001695**
- Gemini: 1.500 × 0,30 / 1.000.000 = US$ 0,00045 (entrada) + 4.000 × 2,50 / 1.000.000 = US$ 0,01 (saída) = **US$ 0,01045**

| Usuários | Gerações/mês | Tokens de entrada | Tokens de saída | Groq (US$/mês) | Gemini (US$/mês) |
|---|---|---|---|---|---|
| 100 | 100 × 3 = 300 | 450 mil | 1,2 milhão | 0,45 × 0,17 = 0,0765 + 1,2 × 0,36 = 0,432 → **≈ 0,51** | 0,45 × 0,30 = 0,135 + 1,2 × 2,50 = 3,00 → **≈ 3,14** |
| 1.000 | 1.000 × 3 = 3.000 | 4,5 milhões | 12 milhões | 4,5 × 0,17 = 0,765 + 12 × 0,36 = 4,32 → **≈ 5,09** | 4,5 × 0,30 = 1,35 + 12 × 2,50 = 30,00 → **≈ 31,35** |

**Leitura:** em valores pequenos nos dois casos, mas o Gemini sai cerca de 6 vezes mais caro, porque a saída custa 2,50 contra 0,36 e a saída é a maior parte dos tokens. Se o raciocínio do modelo dobrar a saída, o custo da parte de saída dobra junto. Valores em dólar, sem impostos e sem câmbio.

**Cabe no plano gratuito?** Depende dos limites reais, ainda não confirmados. Se valessem os números de página do Groq (RPD 100, TPD 200 K, TPM 8 K): 3.000 gerações por mês são cerca de 100 por dia, no limite de pedidos; e uma geração de ~5.500 tokens ocupa quase todo o limite por minuto. Com 100 usuários (cerca de 10 gerações por dia) sobraria folga. Conferir no painel.

---

## Alternativas consideradas

- **Gemini inicial e Groq como saída:** melhor chance de qualidade em português e contexto enorme, mas custo cerca de 6 vezes maior se sair do gratuito e **dados do plano gratuito usados para melhorar os produtos do Google** (documentado). Foi a escolha da usuária inverter: Groq primeiro.
- **Gemini 3.1 Flash-Lite (`gemini-3.1-flash-lite`):** também estável; não comparei preço e limites. Pode ser avaliado se o 3.5 Flash-Lite não servir.
- **Failover automático entre os dois:** descartado por ora. Exigiria duas chaves e dois modelos nas variáveis, mudaria a regra 08 e o ADR 0001, e dobraria o consumo de tokens em caso de falha. Pode voltar numa nova versão deste ADR se a instabilidade for um problema real.
- **Outros provedores (OpenAI, Anthropic etc.):** fora do briefing, que pede plano gratuito entre Google AI Studio e Groq.

---

## Consequências

### Positivas
- Custo zero na fase 2, se os limites gratuitos bastarem, e muito baixo se não bastarem (estimativa acima).
- Resposta rápida para o usuário (~1000 tokens/s informado no Groq), o que ajuda a mensagem de "gerando…".
- Troca de provedor sem mexer no código do app (três variáveis).

### Negativas e riscos
- **Qualidade e idioma não medidos:** um modelo de 20 B pode errar mais em português e em detalhes; a primeira spec de IA deve ter um teste de qualidade com roteiros reais e a possibilidade de a usuária editar ou apagar tudo (regra 08).
- **Limites gratuitos pequenos:** se o RPD de 100 do Groq se confirmar, poucas usuárias gerando no mesmo dia já bloqueiam o app; é preciso mostrar mensagem amigável no 429 e respeitar o `retry-after`.
- **Uso dos dados no plano gratuito:** desconhecido no Groq e confirmado como "usado para melhorar produtos" no Gemini gratuito. Por isso nunca enviamos dados pessoais (regra 08).
- **Tokens de raciocínio** podem inflar entrada e saída; precisam de teste com o raciocínio no nível mais baixo.
- **Saída estruturada no Groq não confirmada** (ADR 0001 v2).
- **Dependência de duas contas e de dois painéis** para manter o plano de saída pronto; a chave do Gemini só precisa existir quando a troca for feita.

---

## Plano de saída (trocar de provedor)

Graças à LangChain e ao módulo `lib/ia/`, trocar do Groq para o Gemini (ou o contrário) não muda código:

1. No `.env.local` e no painel da Vercel, alterar as três variáveis: `IA_PROVEDOR` (`groq` → `google`), `IA_MODELO` (`openai/gpt-oss-20b` → `gemini-3.5-flash-lite`) e `IA_API_KEY` (chave do novo provedor, Secret). `IA_PROVEDOR` e `IA_MODELO` são Config.
2. Redeploy na Vercel (variáveis só valem num novo deploy).
3. Gerar um roteiro de teste e conferir a resposta e o registro de uso.
4. Registrar a troca numa nova versão deste ADR, aprovada pela usuária (regra 08).

Se o prompt ou o formato precisarem de ajuste por diferença de comportamento entre os modelos, isso vira tarefa ou spec própria, e o prompt copiado na spec é atualizado.

---

## Quando este ADR deve ser revisto

- Quando os **limites gratuitos reais** forem conferidos no painel (antes da aprovação).
- Depois do **teste de qualidade e de saída estruturada** com o Groq.
- Se o app passar a ter **uso comercial** ou ultrapassar os limites do plano gratuito.
- Se um provedor **mudar preço, limites, política de dados** ou descontinuar o modelo (o Google já informou descontinuações de outros modelos Gemini).
- Se a média real de tokens por geração, registrada na tabela de uso, for bem diferente da hipótese (1.500 de entrada e 4.000 de saída).
- Se a taxa de falhas do Groq justificar o failover automático.

---

## Perguntas em aberto

1. **Limites do plano gratuito** de cada modelo (RPM, RPD, TPM): quais são os valores no seu painel? Os números da página do Groq parecem ser do plano Developer.
2. **Preço pago do Groq:** o valor 0,17 / 0,36 é do plano que você usaria? A página não diz de qual plano.
3. **Política de dados do Groq no plano gratuito:** quer que eu leia a página `/docs/your-data` e acrescente aqui?
4. **Tokens por geração:** posso medir com uma geração real de exemplo para trocar a hipótese por um número?
5. **Saída estruturada no Groq:** posso fazer o teste real curto (zod e `includeRaw`) nos dois provedores antes da aprovação?
6. **Raciocínio:** aceita que a spec peça o nível mais baixo de raciocínio para economizar tokens, mesmo com risco de qualidade menor?
7. **Limite por usuário:** a spec deve fixar um número de gerações por dia por usuário (regra 08 pede conferir o limite do dia)? Qual?
8. **Gemini 3.1 Flash-Lite:** quer que eu compare também esse modelo como alternativa?
