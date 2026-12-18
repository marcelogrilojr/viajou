"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { buscarSerieCambio } from "@/lib/apis/frankfurter";
import { hojeNoFuso } from "@/lib/datas";
import { createClient } from "@/lib/supabase/server";
import {
  FUSO_EXEMPLO,
  MOEDA_EXEMPLO,
  montarViagemExemplo,
  periodoDaSerie,
} from "./viagem-exemplo";

const ERRO_EXEMPLO =
  "Não foi possível criar a viagem de exemplo agora. Tente novamente em instantes.";

/**
 * Cria a viagem de exemplo para a conta logada (RN-21 a RN-25; decisão técnica 9).
 * 1) busca UMA série de câmbio; 2) só então grava viagem, planejados e gastos;
 * se uma gravação falhar, apaga a viagem (o cascade leva o resto) — nada fica pela metade.
 */
export async function criarViagemExemploAction(): Promise<{ erro?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const hoje = hojeNoFuso(FUSO_EXEMPLO);
  const { de, ate } = periodoDaSerie(hoje);

  let serie;
  try {
    serie = await buscarSerieCambio(MOEDA_EXEMPLO, de, ate);
  } catch {
    return { erro: ERRO_EXEMPLO };
  }
  const exemplo = montarViagemExemplo(hoje, serie);
  if (!exemplo) return { erro: ERRO_EXEMPLO };

  // O user_id vem do banco (default auth.uid()), nunca daqui (regra 02).
  const { data: viagem, error: erroViagem } = await supabase
    .from("viagens")
    .insert(exemplo.viagem)
    .select("id")
    .single();
  if (erroViagem || !viagem) return { erro: ERRO_EXEMPLO };

  const { error: erroPlanejados } = await supabase
    .from("orcamentos_categoria")
    .insert(exemplo.planejados.map((p) => ({ ...p, viagem_id: viagem.id })));
  const { error: erroGastos } = erroPlanejados
    ? { error: erroPlanejados }
    : await supabase
        .from("gastos")
        .insert(exemplo.gastos.map((g) => ({ ...g, viagem_id: viagem.id })));

  if (erroPlanejados || erroGastos) {
    await supabase.from("viagens").delete().eq("id", viagem.id).eq("user_id", user.id);
    return { erro: ERRO_EXEMPLO };
  }

  revalidatePath("/");
  redirect(`/viagens/${viagem.id}`);
}
