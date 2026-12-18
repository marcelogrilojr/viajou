-- Spec 003 (gastos, câmbio e painel), decisão técnica 6.
-- Só acrescenta colunas e uma restrição: nenhuma tabela, policy ou grant novo.
-- A RLS de viagens e gastos (spec 001) já vale para as colunas novas.

-- RN-22/RN-23: marca a viagem de exemplo criada pelo app.
alter table public.viagens
  add column exemplo boolean not null default false;

-- RN-10: data da cotação devolvida pela Frankfurter (pode ser anterior à data do gasto).
-- Nula em gasto em BRL ou com cotação manual.
alter table public.gastos
  add column data_cotacao date;

-- RN-05: descrição com até 80 caracteres.
alter table public.gastos
  add constraint gastos_descricao_ate_80 check (char_length(descricao) <= 80);
