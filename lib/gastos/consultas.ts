import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ehUuid } from "@/lib/viagens/consultas";
import { COLUNAS_GASTO, type Gasto, type OrcamentoCategoria } from "./tipos";

// Leituras de gastos e orçamentos da conta logada (spec 003).
// A RLS já limita à conta; o filtro por user_id é uma proteção a mais, como na spec 002.

/** O PostgREST pode devolver numeric como texto; normaliza para número. */
function normalizarGasto(linha: Gasto): Gasto {
  return {
    ...linha,
    valor_original: Number(linha.valor_original),
    taxa_cambio_para_brl: Number(linha.taxa_cambio_para_brl),
    valor_brl: Number(linha.valor_brl),
  };
}

async function clienteComUsuario() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, userId: user.id };
}

/** Gastos de uma viagem, do mais recente para o mais antigo. Lança erro em falha do banco. */
export async function listarGastos(viagemId: string): Promise<Gasto[]> {
  const { supabase, userId } = await clienteComUsuario();
  if (!ehUuid(viagemId)) return [];
  const { data, error } = await supabase
    .from("gastos")
    .select(COLUNAS_GASTO)
    .eq("viagem_id", viagemId)
    .eq("user_id", userId)
    .order("data_gasto", { ascending: false })
    .order("criado_em", { ascending: false })
    .overrideTypes<Gasto[], { merge: false }>();
  if (error) throw new Error("Não foi possível carregar os gastos.");
  return (data ?? []).map(normalizarGasto);
}

/**
 * Um gasto da viagem, ou null se o id é inválido, não existe, é de outra viagem
 * ou de outra conta (RN-15). Lança erro em falha do banco.
 */
export async function buscarGasto(viagemId: string, gastoId: string): Promise<Gasto | null> {
  const { supabase, userId } = await clienteComUsuario();
  if (!ehUuid(viagemId) || !ehUuid(gastoId)) return null;
  const { data, error } = await supabase
    .from("gastos")
    .select(COLUNAS_GASTO)
    .eq("id", gastoId)
    .eq("viagem_id", viagemId)
    .eq("user_id", userId)
    .maybeSingle()
    .overrideTypes<Gasto, { merge: false }>();
  if (error) throw new Error("Não foi possível carregar o gasto.");
  return data ? normalizarGasto(data) : null;
}

/** Valores planejados por categoria (só as categorias preenchidas). Lança erro em falha do banco. */
export async function listarOrcamentos(viagemId: string): Promise<OrcamentoCategoria[]> {
  const { supabase, userId } = await clienteComUsuario();
  if (!ehUuid(viagemId)) return [];
  const { data, error } = await supabase
    .from("orcamentos_categoria")
    .select("categoria, valor_planejado_brl")
    .eq("viagem_id", viagemId)
    .eq("user_id", userId)
    .overrideTypes<OrcamentoCategoria[], { merge: false }>();
  if (error) throw new Error("Não foi possível carregar o orçamento por categoria.");
  return (data ?? []).map((linha) => ({
    ...linha,
    valor_planejado_brl: Number(linha.valor_planejado_brl),
  }));
}
