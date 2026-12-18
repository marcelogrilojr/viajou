# Regra 03 — Segredos e acesso

- Valores de configuração ficam no .env.local, que nunca vai para o Git. Mantenha o .env.example só com os nomes.
- Eu preencho o .env.local. Nunca me peça para colar chaves ou senhas no chat, e nunca escreva valores em arquivos, logs ou respostas.
- No navegador, só NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Não use chaves legadas que começam com "eyJ".
- Este projeto NÃO usa a secret key (service_role). Se achar que precisa, pare e me explique por quê.
- Login com Supabase Auth (e-mail e senha), usando @supabase/ssr com a sessão em cookies.
- Páginas privadas: proteja no proxy.ts (Next 16) e confira o usuário no servidor em cada página e ação. Esconder um botão não é proteção.
- Senha do banco: digitada por mim no terminal quando o CLI pedir. Nunca no chat.