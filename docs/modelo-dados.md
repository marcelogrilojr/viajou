# Modelo de Dados — Viajou!

**Última migration aplicada:** `20261218235724_roteiro_mala_e_uso_da_ia.sql`
**Atualizado em:** 18/12/2026  
**Specs relacionadas:** [001-contas-e-dados.md](./specs/001-contas-e-dados.md), [002-destino-e-clima.md](./specs/002-destino-e-clima.md), [003-gastos-cambio-e-painel.md](./specs/003-gastos-cambio-e-painel.md)

**Migrations aplicadas:**
1. `20261215003633_fase1_contas_e_dados.sql`: tabelas, RLS, policies e grants da fase 1 (spec 001).
2. `20261218163746_viagens_orcamento_total_e_regiao.sql`: `orcamento_total_brl` e `destino_regiao` em `viagens` (spec 002, T1).
3. `20261218172315_gastos_cotacao_e_viagem_exemplo.sql`: `exemplo` em `viagens`; `data_cotacao` e limite de 80 caracteres na descrição em `gastos` (spec 003, decisão 6).

---

## 4. Roteiro e mala com IA

Migration `20261218235724_roteiro_mala_e_uso_da_ia.sql` da [spec 004](./specs/004-roteiro-e-mala-com-ia.md), aplicada em 18/12/2026. As três novas tabelas usam id UUID, user_id da sessão, criado_em, RLS por conta e privilégios de leitura e escrita apenas para authenticated. As políticas conferem também a titularidade da viagem vinculada.

| Tabela | Campos e vínculos |
| --- | --- |
| viagens | interesses text[] (1 a 5), estilo text e geracao_ia_ate timestamptz opcionais |
| roteiro_itens | viagem_id uuid em cascata, data date, periodo, titulo, descricao opcional e origem em texto, atualizado_em timestamptz |
| mala_itens | viagem_id uuid em cascata, nome, categoria e origem em texto, marcado boolean inicialmente falso, atualizado_em timestamptz |
| geracoes_ia | viagem_id uuid fica nulo na exclusão da viagem, provedor, modelo e resultado em texto, tentativa smallint, tokens_entrada e tokens_saida integer opcionais |

Funções com permissões de quem chama. `reservar_geracao` salva as escolhas e reserva por dois minutos. `substituir_sugestoes_ia` exige a reserva vigente e troca as sugestões no intervalo gerado e na mala. `apagar_sugestoes_ia` apaga as sugestões de toda a viagem. Ambas preservam itens próprios e são transacionais.

## Visão geral e segurança

- Todas as tabelas ficam no schema `public`.
- Todas têm `id uuid primary key default gen_random_uuid()` e `user_id uuid not null references auth.users(id) on delete cascade default auth.uid()`.
- Todas têm **Row Level Security (RLS)** habilitada com políticas de `select`, `insert`, `update` e `delete` restritas a `auth.uid() = user_id` para o papel `authenticated`.
- O papel `anon` tem todos os privilégios revogados (`revoke all`).
- Tabelas filhas (`orcamentos_categoria` e `gastos`) validam nas políticas de `insert` e `update` que o `viagem_id` também pertence ao próprio `auth.uid()`.
- Todas as tabelas possuem trigger `before update` (`public.definir_atualizado_em()`) que atualiza `atualizado_em`.

---

## Tabelas

### 1. `public.perfis`
Perfil individual (1:1 com `auth.users`) contendo o `username` único e definitivo da usuária.

| Coluna | Tipo | Nulo | Padrão / Restrições |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | não | `primary key default gen_random_uuid()` |
| `user_id` | `uuid` | não | `unique references auth.users(id) on delete cascade default auth.uid()` |
| `username` | `text` | não | `unique check (char_length(trim(username)) > 0)` |
| `criado_em` | `timestamptz` | não | `default now()` |
| `atualizado_em` | `timestamptz` | não | `default now()` |

### 2. `public.viagens`
Viagens planejadas pela usuária (`0..N` por conta).

| Coluna | Tipo | Nulo | Padrão / Restrições |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | não | `primary key default gen_random_uuid()` |
| `user_id` | `uuid` | não | `references auth.users(id) on delete cascade default auth.uid()` |
| `nome` | `text` | não | `check (char_length(trim(nome)) > 0)` |
| `destino_cidade` | `text` | não | `check (char_length(trim(destino_cidade)) > 0)` |
| `destino_pais` | `text` | não | `check (char_length(trim(destino_pais)) > 0)` |
| `destino_codigo_pais` | `char(2)` | não | `check (char_length(trim(destino_codigo_pais)) = 2)` |
| `latitude` | `numeric(9,6)` | não | — |
| `longitude` | `numeric(9,6)` | não | — |
| `fuso_horario` | `text` | não | `check (char_length(trim(fuso_horario)) > 0)` |
| `moeda_destino` | `text` | não | `check (moeda_destino in ('BRL','ARS','CLP','UYU','USD','EUR'))` |
| `data_inicio` | `date` | não | — |
| `data_fim` | `date` | não | `check (data_fim >= data_inicio)` |
| `orcamento_total_brl` | `numeric(12,2)` | não | sem default; `check (orcamento_total_brl >= 0)` (spec 002) |
| `destino_regiao` | `text` | sim | estado/região do destino (`admin1` da busca de cidades) (spec 002) |
| `exemplo` | `boolean` | não | `default false`; `true` na viagem de exemplo criada pelo app (spec 003) |
| `criado_em` | `timestamptz` | não | `default now()` |
| `atualizado_em` | `timestamptz` | não | `default now()` |

**Índices:** `idx_viagens_user_id (user_id)`.

### 3. `public.orcamentos_categoria`
Orçamento planejado em reais (`BRL`) por categoria fixa (`0..5` por viagem).

| Coluna | Tipo | Nulo | Padrão / Restrições |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | não | `primary key default gen_random_uuid()` |
| `user_id` | `uuid` | não | `references auth.users(id) on delete cascade default auth.uid()` |
| `viagem_id` | `uuid` | não | `references public.viagens(id) on delete cascade` |
| `categoria` | `text` | não | `check (categoria in ('hospedagem','transporte','comida','passeios','compras'))` |
| `valor_planejado_brl` | `numeric(12,2)` | não | `check (valor_planejado_brl >= 0)` |
| `criado_em` | `timestamptz` | não | `default now()` |
| `atualizado_em` | `timestamptz` | não | `default now()` |

**Restrições adicionais:** `unique (viagem_id, categoria)`.  
**Índices:** `idx_orcamentos_categoria_user_id (user_id)`.

### 4. `public.gastos`
Gastos reais lançados em cada viagem (`0..N` por viagem), com valor original e valor convertido para reais.

| Coluna | Tipo | Nulo | Padrão / Restrições |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | não | `primary key default gen_random_uuid()` |
| `user_id` | `uuid` | não | `references auth.users(id) on delete cascade default auth.uid()` |
| `viagem_id` | `uuid` | não | `references public.viagens(id) on delete cascade` |
| `categoria` | `text` | não | `check (categoria in ('hospedagem','transporte','comida','passeios','compras'))` |
| `descricao` | `text` | não | `check (char_length(trim(descricao)) > 0)`; `check (char_length(descricao) <= 80)` (spec 003) |
| `data_gasto` | `date` | não | — |
| `moeda_original` | `text` | não | `check (moeda_original in ('BRL','ARS','CLP','UYU','USD','EUR'))` |
| `valor_original` | `numeric(12,2)` | não | `check (valor_original > 0)` |
| `taxa_cambio_para_brl` | `numeric(18,8)` | não | `check (taxa_cambio_para_brl > 0)` |
| `valor_brl` | `numeric(12,2)` | não | `check (valor_brl > 0)` |
| `cotacao_manual` | `boolean` | não | `default false` |
| `data_cotacao` | `date` | sim | data da cotação usada (Frankfurter); nula em BRL ou cotação manual (spec 003) |
| `criado_em` | `timestamptz` | não | `default now()` |
| `atualizado_em` | `timestamptz` | não | `default now()` |

**Índices:** `idx_gastos_user_id (user_id)`, `idx_gastos_viagem_id (viagem_id)`.

---

## Diagrama de relacionamentos

```text
auth.users (1) ────── (1)   public.perfis
auth.users (1) ────── (0..N) public.viagens
public.viagens (1) ── (0..5) public.orcamentos_categoria
public.viagens (1) ── (0..N) public.gastos
```
