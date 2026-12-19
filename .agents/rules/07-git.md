# Regra 07 — Git e GitHub

- O repositório remoto é privado, no GitHub, na conta pessoal do dono do projeto. A branch main é a produção: cada push na main publica o app na Vercel (regra 09).
- A branch principal se chama main, aqui e no GitHub. Antes do primeiro push, confira com git branch --show-current; se tiver outro nome (como master), proponha git branch -M main e espere a minha aprovação. O primeiro push é git push -u origin main.
- Um commit por spec ou tarefa concluída. Não misture mudanças sem relação.
- Antes de qualquer git add, mostre o resumo do commit:
  1. o resultado do npm run build;
  2. a lista de arquivos (novos, alterados e apagados), a partir do git status;
  3. a conferência de que nenhum segredo, dado pessoal ou pasta gerada vai junto (.env.local, node_modules, .next, .tmp, supabase/.temp), incluindo uma busca por valores de chaves (sb_secret_, gsk_, AIza e parecidos) em todos os arquivos do commit;
  4. a mensagem de commit proposta;
  5. o aviso: "o push publica o app em produção".
- Espere eu escrever exatamente: autorizo o commit e o push
- Qualquer outra resposta não é autorização. A autorização vale para um commit só.
- Mensagens em português, dizendo o que muda para quem usa e citando a spec ("spec 004: roteiro e mala com IA").
- Proibido sem a minha aprovação explícita: --force, reset --hard, rebase, clean, --amend em commit já enviado, mudar o .gitignore para deixar de ignorar algo, mudar configurações do repositório.
- Push recusado: pare e explique em linguagem simples; nunca use --force.
- Se o GitHub bloquear o push por encontrar um segredo: pare, mostre o arquivo e me lembre de trocar a chave no provedor antes de qualquer outra coisa.
- Enquanto houver uma pessoa no projeto, os commits vão direto na main. Com equipe, cada mudança passa por branch, Pull Request revisado por outra pessoa e homologação, com a main protegida.