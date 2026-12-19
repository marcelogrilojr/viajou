# Regra 09 — Publicação

- Hospedagem: Vercel, plano Hobby (uso não comercial), ligada ao repositório do GitHub. Produção = branch main; publicar = push na main (regra 07).
- Não use a Vercel CLI nem crie vercel.json sem a minha aprovação.
- Antes de propor um commit: npm run build sem erros.
- Variáveis: os valores ficam no .env.local e no painel da Vercel, cadastrados por mim. Variável nova: acrescente o nome no .env.example e me avise, dizendo se é Config ou Secret e que é preciso fazer redeploy. IA_API_KEY é Secret.
- Nunca escreva endereços de produção, chaves ou senhas no código.
- O servidor da Vercel é Linux: nomes de arquivos em minúsculas, importados exatamente como se chamam.
- Região das funções: gru1 (São Paulo), perto do banco. No Hobby, uma função pode durar até 300 segundos: a chamada à IA precisa de um timeout menor que isso e de uma mensagem de "gerando…" na tela.
- Quando a produção quebrar: eu faço o Instant Rollback; depois investigamos pelos logs e corrigimos com uma spec ou tarefa.
- Se o app passar a ter uso comercial, os planos gratuitos (Vercel, Supabase, APIs e IA) precisam ser revistos.