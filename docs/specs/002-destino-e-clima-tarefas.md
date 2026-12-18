# Tarefas — Spec 002: Destino e clima

- **Spec relacionada:** [002-destino-e-clima.md](./002-destino-e-clima.md)
- **Plano relacionado:** [002-destino-e-clima-plano.md](./002-destino-e-clima-plano.md)

---

## Lista de tarefas

- [x] **1. Instalar pacotes**
  Explicar e rodar `npm.cmd install recharts server-only`. Pronto quando: os dois aparecem em `package.json` e `npm.cmd run build` continua passando.

- [x] **2. Migration das colunas novas em `viagens`**
  Rodar `npx.cmd supabase login` (com a sua autorização no navegador), criar a migration `viagens_orcamento_total_e_regiao` e mostrar o resumo da regra 02. Esperar "aprovo a migration", rodar `npx.cmd supabase db push` e atualizar `docs/modelo-dados.md`. Pronto quando: no Table Editor, `viagens` tem `orcamento_total_brl` (not null, sem default) e `destino_regiao`, e a RLS continua ativa.

- [x] **3. Regras puras: datas, moedas e dinheiro**
  Criar `lib/datas.ts`, `lib/moedas.ts` e `lib/dinheiro.ts`. Pronto quando: um script temporário em `.tmp/` confere `hojeNoFuso`, 29/02 → 28/02, AR → ARS, PE → sem sugestão, `lerReais("7.500,00") = 7500` e `formatarReais(7500) = "R$ 7.500,00"`.

- [x] **4. Regras puras: fonte do clima e feriados**
  Criar `lib/clima/regra.ts` e `lib/feriados/regra.ts`. Pronto quando: o script temporário confere os casos da spec:
  - viagem em 5 dias com 4 de duração → previsão;
  - julho/2027 → histórico de julho/2026;
  - fronteira (último dia = hoje + 18) → histórico, com previsão a partir de hoje + 3;
  - 30/12/2026 a 02/01/2027 → anos 2026 e 2027;
  - 27/05/2027 (quinta) → "dá para emendar (sexta, 28/05)".

- [x] **5. Módulos das APIs em `lib/apis/`**
  Criar os 4 módulos (geocoding, previsão, histórico e feriados) com `server-only`, `"use cache"` + `cacheLife`, timeout de 8 s e erro lançado em caso de falha. Pronto quando: o build passa e o script temporário chama cada função uma vez com dados fictícios (Buenos Aires, 2027) e recebe o formato esperado.

- [x] **6. Route Handler `/api/cidades`**
  Criar `app/api/cidades/route.ts` (401 sem sessão, lista vazia com menos de 2 caracteres, 502 em falha, moeda sugerida em cada resultado). Pronto quando: sem login, a chamada não devolve cidades; logada, "Santa Maria" devolve até 5 cidades com região e país.

- [x] **7. Consultas, validação e Server Actions de viagem**
  Criar `lib/viagens/consultas.ts`, `lib/viagens/validacao.ts` e `lib/viagens/actions.ts` (criar, editar, apagar), com a sessão conferida no servidor e sem `user_id` vindo do formulário. Pronto quando: o build passa e cada regra de validação tem a mensagem da spec.

- [x] **8. Formulário e busca de cidade**
  Criar `components/viagens/busca-cidade.tsx` e `components/viagens/formulario-viagem.tsx`. Pronto quando: a busca espera 400 ms e 2 letras, mostra os 5 estados (dica, buscando, nenhum, erro e resultados), sugere a moeda e deixa trocar.

- [x] **9. Páginas de criar e editar viagem**
  Criar `app/viagens/nova/page.tsx` e `app/viagens/[id]/editar/page.tsx`. Pronto quando: criar leva à página da viagem; editar salva e volta; viagem de outra conta mostra "Viagem não encontrada".

- [x] **10. Minhas viagens com seções**
  Alterar `app/page.tsx` e `components/viagens/lista-viagens.tsx` ("Próximas viagens", "Viagens passadas", cartão com link, região e orçamento em R$, estado vazio com link ativo). Pronto quando: a ordem segue a RN-08.

- [x] **11. Página da viagem: cabeçalho, apagar e créditos**
  Criar `app/viagens/[id]/page.tsx`, `components/viagens/apagar-viagem.tsx` e `components/creditos-fontes.tsx`. Pronto quando: aparecem o cabeçalho com "Editar" e "Apagar viagem" e a caixa de confirmação; a página "não encontrada" não chama nenhuma API.

- [x] **12. Bloco de clima com gráficos**
  Criar `components/clima/bloco-clima.tsx`, `grafico-temperatura.tsx`, `grafico-chuva.tsx` e `tabela-clima.tsx`. Pronto quando:
  - os avisos da RN-14 e da RN-13 aparecem;
  - temperatura é uma linha com 2 séries, e chuva são barras em % (previsão) ou mm (histórico);
  - não há dois eixos Y e há a tabela;
  - a falha mostra a mensagem e "Tentar novamente".

- [x] **13. Bloco de feriados**
  Criar `components/feriados/bloco-feriados.tsx` (só para destino BR, com virada do ano, emendas e aviso de só nacionais). Pronto quando: os casos dos CA-05 a CA-07 aparecem certos, e uma viagem a Buenos Aires não chama a BrasilAPI.

- [x] **14. Build e testes dos critérios de aceite (CA-01 a CA-20)**
  Rodar `npm.cmd run build` sem erros, fazer a simulação de falha da previsão (CA-09) e desfazê-la, entregar o SQL de datas para os CA-18 e CA-19 e o roteiro de teste de cada critério. Pronto quando: os 20 critérios estiverem marcados com resultado na spec.

- [x] **15. Encerramento**
  Apagar `.tmp/`, registrar o histórico (regra 06), atualizar o "Estado atual" do `AGENTS.md` e mostrar o resumo do commit. Esperar "autorizo o commit".
