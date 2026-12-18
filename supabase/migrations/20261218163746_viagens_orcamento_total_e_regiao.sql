-- Spec 002 (destino e clima), decisão técnica T1.
-- Adiciona o orçamento total em reais e o estado/região do destino à tabela de viagens.
-- RLS, policies e grants da spec 001 são por tabela e continuam valendo para as colunas novas.

-- Orçamento total (RN-05): obrigatório, em reais, maior ou igual a zero.
-- O default 0 existe só para aplicar a coluna se já houver viagens de teste; ele é removido logo em seguida,
-- então o app sempre precisa informar o valor.
alter table public.viagens
  add column orcamento_total_brl numeric(12,2) not null default 0
  constraint viagens_orcamento_total_brl_nao_negativo check (orcamento_total_brl >= 0);

alter table public.viagens
  alter column orcamento_total_brl drop default;

-- Estado/região do destino (admin1 da busca de cidades); pode faltar em algumas cidades.
alter table public.viagens
  add column destino_regiao text;
