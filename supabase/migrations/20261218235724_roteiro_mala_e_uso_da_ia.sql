alter table public.viagens
  add column interesses text[] check (cardinality(interesses) between 1 and 5
    and interesses <@ array['Museus e cultura','Natureza e parques','Gastronomia','Vida noturna','Compras','História e arquitetura','Praia','Esporte e aventura']),
  add column estilo text check (estilo in ('cultural','aventura','relaxante','festa')),
  add column geracao_ia_ate timestamptz;

create table public.roteiro_itens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  viagem_id uuid not null references public.viagens(id) on delete cascade,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  origem text not null check (origem in ('ia','usuaria')),
  data date not null,
  periodo text not null check (periodo in ('manha','tarde','noite')),
  titulo text not null check (length(btrim(titulo)) between 1 and 80),
  descricao text check (length(descricao) <= 200)
);
create trigger trg_roteiro_itens_atualizado_em before update on public.roteiro_itens
  for each row execute function public.definir_atualizado_em();
create index on public.roteiro_itens(viagem_id);
create index on public.roteiro_itens(user_id);
alter table public.roteiro_itens enable row level security;
revoke all on public.roteiro_itens from public, anon, authenticated;
grant select, insert, update, delete on public.roteiro_itens to authenticated;
create policy ler on public.roteiro_itens for select to authenticated using (auth.uid() = user_id);
create policy apagar on public.roteiro_itens for delete to authenticated using (auth.uid() = user_id);
create policy inserir on public.roteiro_itens for insert to authenticated
  with check (auth.uid() = user_id and (exists (
    select 1 from public.viagens v where v.id = roteiro_itens.viagem_id and v.user_id = auth.uid()
  )));
create policy editar on public.roteiro_itens for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and (exists (
    select 1 from public.viagens v where v.id = roteiro_itens.viagem_id and v.user_id = auth.uid()
  )));

create table public.mala_itens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  viagem_id uuid not null references public.viagens(id) on delete cascade,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  origem text not null check (origem in ('ia','usuaria')),
  nome text not null check (length(btrim(nome)) between 1 and 60),
  categoria text not null check (categoria in ('roupas','higiene','documentos','eletronicos','outros')),
  marcado boolean not null default false
);
create trigger trg_mala_itens_atualizado_em before update on public.mala_itens
  for each row execute function public.definir_atualizado_em();
create index on public.mala_itens(viagem_id);
create index on public.mala_itens(user_id);
alter table public.mala_itens enable row level security;
revoke all on public.mala_itens from public, anon, authenticated;
grant select, insert, update, delete on public.mala_itens to authenticated;
create policy ler on public.mala_itens for select to authenticated using (auth.uid() = user_id);
create policy apagar on public.mala_itens for delete to authenticated using (auth.uid() = user_id);
create policy inserir on public.mala_itens for insert to authenticated
  with check (auth.uid() = user_id and (exists (
    select 1 from public.viagens v where v.id = mala_itens.viagem_id and v.user_id = auth.uid()
  )));
create policy editar on public.mala_itens for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and (exists (
    select 1 from public.viagens v where v.id = mala_itens.viagem_id and v.user_id = auth.uid()
  )));

create table public.geracoes_ia (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  viagem_id uuid references public.viagens(id) on delete set null,
  criado_em timestamptz not null default now(),
  provedor text not null check (provedor in ('google','groq')),
  modelo text not null,
  tokens_entrada integer check (tokens_entrada >= 0),
  tokens_saida integer check (tokens_saida >= 0),
  resultado text not null check (resultado in ('sucesso','limite','chave_invalida','modelo_inexistente','demora','formato','outro_erro')),
  tentativa smallint not null check (tentativa in (1,2))
);
create index on public.geracoes_ia(viagem_id);
create index on public.geracoes_ia(user_id);
alter table public.geracoes_ia enable row level security;
revoke all on public.geracoes_ia from public, anon, authenticated;
grant select, insert, update, delete on public.geracoes_ia to authenticated;
create policy ler on public.geracoes_ia for select to authenticated using (auth.uid() = user_id);
create policy apagar on public.geracoes_ia for delete to authenticated using (auth.uid() = user_id);
create policy inserir on public.geracoes_ia for insert to authenticated
  with check (auth.uid() = user_id and (viagem_id is null or exists (
    select 1 from public.viagens v where v.id = geracoes_ia.viagem_id and v.user_id = auth.uid()
  )));
create policy editar on public.geracoes_ia for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and (viagem_id is null or exists (
    select 1 from public.viagens v where v.id = geracoes_ia.viagem_id and v.user_id = auth.uid()
  )));

create function public.reservar_geracao(p_viagem uuid,p_interesses text[],p_estilo text)
returns timestamptz language sql security invoker set search_path = '' as $$
  update public.viagens
  set geracao_ia_ate = clock_timestamp() + interval '2 minutes',
      interesses = p_interesses, estilo = p_estilo
  where id = p_viagem and user_id = auth.uid()
    and (geracao_ia_ate is null or geracao_ia_ate <= clock_timestamp())
    and data_fim >= (now() at time zone fuso_horario)::date
  returning geracao_ia_ate;
$$;

create function public.substituir_sugestoes_ia(p_viagem uuid,p_reserva timestamptz,
  p_inicio date,p_fim date,p_atividades jsonb,p_mala jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.viagens where id=p_viagem and user_id=auth.uid()
    and geracao_ia_ate=p_reserva and geracao_ia_ate>clock_timestamp()
    and p_inicio=greatest(data_inicio,(now() at time zone fuso_horario)::date)
    and data_fim=p_fim for update;
  if not found or coalesce(jsonb_array_length(p_atividades),0)=0
     or coalesce(jsonb_array_length(p_mala),0)=0 then
    raise exception 'Geração indisponível';
  end if;
  delete from public.roteiro_itens where viagem_id=p_viagem and origem='ia' and data between p_inicio and p_fim;
  delete from public.mala_itens where viagem_id=p_viagem and origem='ia';
  insert into public.roteiro_itens(viagem_id,origem,data,periodo,titulo,descricao)
    select p_viagem,'ia',a.data,a.periodo,a.titulo,a.descricao
    from jsonb_to_recordset(p_atividades) as a(data date,periodo text,titulo text,descricao text)
    where a.data between p_inicio and p_fim;
  if not found then raise exception 'Datas inválidas'; end if;
  insert into public.mala_itens(viagem_id,origem,nome,categoria)
    select p_viagem,'ia',m.nome,m.categoria
    from jsonb_to_recordset(p_mala) as m(nome text,categoria text);
end;
$$;

create function public.apagar_sugestoes_ia(p_viagem uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.viagens where id=p_viagem and user_id=auth.uid() for update;
  if not found then raise exception 'Viagem não encontrada'; end if;
  delete from public.roteiro_itens where viagem_id=p_viagem and origem='ia';
  delete from public.mala_itens where viagem_id=p_viagem and origem='ia';
end;
$$;

revoke all on function public.reservar_geracao(uuid,text[],text) from public, anon;
grant execute on function public.reservar_geracao(uuid,text[],text) to authenticated;
revoke all on function public.substituir_sugestoes_ia(uuid,timestamptz,date,date,jsonb,jsonb) from public, anon;
grant execute on function public.substituir_sugestoes_ia(uuid,timestamptz,date,date,jsonb,jsonb) to authenticated;
revoke all on function public.apagar_sugestoes_ia(uuid) from public, anon;
grant execute on function public.apagar_sugestoes_ia(uuid) to authenticated;
