import "server-only";
import { redirect } from "next/navigation";
import { hojeNoFuso } from "@/lib/datas";
import { createClient } from "@/lib/supabase/server";
import { COLUNAS_VIAGEM, type Viagem } from "./tipos";

const FORMATO_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ehUuid(valor: string) {
  return FORMATO_UUID.test(valor);
}

/** O PostgREST pode devolver numeric como texto; normaliza para número. */
function normalizar(linha: Viagem): Viagem {
  return {
    ...linha,
    latitude: Number(linha.latitude),
    longitude: Number(linha.longitude),
    orcamento_total_brl: Number(linha.orcamento_total_brl),
  };
}

export type ViagensSeparadas = {
  proximas: Viagem[];
  passadas: Viagem[];
};

/**
 * Viagens da conta logada em duas seções (RN-08):
 * próximas (fim hoje ou depois) pela data de início crescente; passadas pela data de fim decrescente.
 * "Hoje" é calculado no fuso de cada destino (T5).
 */
export async function listarViagens(
  userId: string
): Promise<{ ok: true; viagens: ViagensSeparadas } | { ok: false }> {
  const supabase = await createClient();
  // A RLS já limita à conta logada; o filtro por user_id é uma proteção a mais.
  const { data, error } = await supabase
    .from("viagens")
    .select(COLUNAS_VIAGEM)
    .eq("user_id", userId)
    .overrideTypes<Viagem[], { merge: false }>();

  if (error) return { ok: false };

  const viagens = (data ?? []).map(normalizar);
  const proximas = viagens
    .filter((v) => v.data_fim >= hojeNoFuso(v.fuso_horario))
    .sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
  const passadas = viagens
    .filter((v) => v.data_fim < hojeNoFuso(v.fuso_horario))
    .sort((a, b) => b.data_fim.localeCompare(a.data_fim));

  return { ok: true, viagens: { proximas, passadas } };
}

/**
 * Uma viagem da conta logada, ou null se o id é inválido, não existe ou é de outra conta (RN-20).
 * Lança erro em falha do banco, para a página mostrar o estado de erro.
 */
export async function buscarViagem(id: string): Promise<Viagem | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  if (!ehUuid(id)) return null;

  const { data, error } = await supabase
    .from("viagens")
    .select(COLUNAS_VIAGEM)
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle()
    .overrideTypes<Viagem, { merge: false }>();

  if (error) throw new Error("Não foi possível carregar a viagem.");
  return data ? normalizar(data) : null;
}
