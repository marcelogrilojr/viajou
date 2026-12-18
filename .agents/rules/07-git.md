# Regra 07 — Git

- Na primeira sessão, rode git init (com a minha aprovação). O .gitignore precisa ignorar .env.local, node_modules, .next e supabase/.temp.
- Um commit por spec implementada. Antes, me mostre: resultado do npm run build, lista de arquivos, conferência de que nenhum segredo vai junto e a mensagem do commit.
- Espere eu escrever exatamente "autorizo o commit". Qualquer outra resposta não vale.
- Por enquanto não há repositório remoto nem push: a publicação entra na fase 2.
- Proibido sem a minha aprovação: --force, reset --hard, rebase, clean, ou qualquer comando que apague histórico.
- Aviso: fazer commit direto na main, sem revisão de outra pessoa, é um fluxo acadêmico. Num time real, cada mudança passaria por branch e Pull Request revisado.