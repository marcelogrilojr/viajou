-- Spec 001: Contas, acesso privado e modelo de dados da Fase 1

-- Funcao utilitaria para atualizar o campo atualizado_em automaticamente
create or replace function public.definir_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

-- 1. Tabela perfis (1:1 com auth.users, armazena username unico e definitivo)
create table public.perfis (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade default auth.uid(),
  username text not null unique check (char_length(trim(username)) > 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create trigger trg_perfis_atualizado_em
before update on public.perfis
for each row execute function public.definir_atualizado_em();

alter table public.perfis enable row level security;

create policy "perfis_select_proprio"
  on public.perfis for select
  to authenticated
  using (auth.uid() = user_id);

create policy "perfis_insert_proprio"
  on public.perfis for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "perfis_update_proprio"
  on public.perfis for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "perfis_delete_proprio"
  on public.perfis for delete
  to authenticated
  using (auth.uid() = user_id);

revoke all on table public.perfis from anon;
grant select, insert, update, delete on table public.perfis to authenticated;

-- 2. Tabela viagens (0..N por usuario)
create table public.viagens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  nome text not null check (char_length(trim(nome)) > 0),
  destino_cidade text not null check (char_length(trim(destino_cidade)) > 0),
  destino_pais text not null check (char_length(trim(destino_pais)) > 0),
  destino_codigo_pais char(2) not null check (char_length(trim(destino_codigo_pais)) = 2),
  latitude numeric(9,6) not null,
  longitude numeric(9,6) not null,
  fuso_horario text not null check (char_length(trim(fuso_horario)) > 0),
  moeda_destino text not null check (moeda_destino in ('BRL', 'ARS', 'CLP', 'UYU', 'USD', 'EUR')),
  data_inicio date not null,
  data_fim date not null check (data_fim >= data_inicio),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index idx_viagens_user_id on public.viagens(user_id);

create trigger trg_viagens_atualizado_em
before update on public.viagens
for each row execute function public.definir_atualizado_em();

alter table public.viagens enable row level security;

create policy "viagens_select_proprio"
  on public.viagens for select
  to authenticated
  using (auth.uid() = user_id);

create policy "viagens_insert_proprio"
  on public.viagens for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "viagens_update_proprio"
  on public.viagens for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "viagens_delete_proprio"
  on public.viagens for delete
  to authenticated
  using (auth.uid() = user_id);

revoke all on table public.viagens from anon;
grant select, insert, update, delete on table public.viagens to authenticated;

-- 3. Tabela orcamentos_categoria (0..5 por viagem, categorias fixas)
create table public.orcamentos_categoria (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  viagem_id uuid not null references public.viagens(id) on delete cascade,
  categoria text not null check (categoria in ('hospedagem', 'transporte', 'comida', 'passeios', 'compras')),
  valor_planejado_brl numeric(12,2) not null check (valor_planejado_brl >= 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (viagem_id, categoria)
);

create index idx_orcamentos_categoria_user_id on public.orcamentos_categoria(user_id);

create trigger trg_orcamentos_categoria_atualizado_em
before update on public.orcamentos_categoria
for each row execute function public.definir_atualizado_em();

alter table public.orcamentos_categoria enable row level security;

create policy "orcamentos_categoria_select_proprio"
  on public.orcamentos_categoria for select
  to authenticated
  using (auth.uid() = user_id);

create policy "orcamentos_categoria_insert_proprio"
  on public.orcamentos_categoria for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.viagens v
      where v.id = viagem_id and v.user_id = auth.uid()
    )
  );

create policy "orcamentos_categoria_update_proprio"
  on public.orcamentos_categoria for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.viagens v
      where v.id = viagem_id and v.user_id = auth.uid()
    )
  );

create policy "orcamentos_categoria_delete_proprio"
  on public.orcamentos_categoria for delete
  to authenticated
  using (auth.uid() = user_id);

revoke all on table public.orcamentos_categoria from anon;
grant select, insert, update, delete on table public.orcamentos_categoria to authenticated;

-- 4. Tabela gastos (0..N por viagem)
create table public.gastos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  viagem_id uuid not null references public.viagens(id) on delete cascade,
  categoria text not null check (categoria in ('hospedagem', 'transporte', 'comida', 'passeios', 'compras')),
  descricao text not null check (char_length(trim(descricao)) > 0),
  data_gasto date not null,
  moeda_original text not null check (moeda_original in ('BRL', 'ARS', 'CLP', 'UYU', 'USD', 'EUR')),
  valor_original numeric(12,2) not null check (valor_original > 0),
  taxa_cambio_para_brl numeric(18,8) not null check (taxa_cambio_para_brl > 0),
  valor_brl numeric(12,2) not null check (valor_brl > 0),
  cotacao_manual boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index idx_gastos_user_id on public.gastos(user_id);
create index idx_gastos_viagem_id on public.gastos(viagem_id);

create trigger trg_gastos_atualizado_em
before update on public.gastos
for each row execute function public.definir_atualizado_em();

alter table public.gastos enable row level security;

create policy "gastos_select_proprio"
  on public.gastos for select
  to authenticated
  using (auth.uid() = user_id);

create policy "gastos_insert_proprio"
  on public.gastos for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.viagens v
      where v.id = viagem_id and v.user_id = auth.uid()
    )
  );

create policy "gastos_update_proprio"
  on public.gastos for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.viagens v
      where v.id = viagem_id and v.user_id = auth.uid()
    )
  );

create policy "gastos_delete_proprio"
  on public.gastos for delete
  to authenticated
  using (auth.uid() = user_id);

revoke all on table public.gastos from anon;
grant select, insert, update, delete on table public.gastos to authenticated;
