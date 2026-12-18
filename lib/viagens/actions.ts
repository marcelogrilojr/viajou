"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ehUuid } from "./consultas";
import type { EstadoFormularioViagem } from "./tipos";
import { lerValoresFormulario, validarViagem } from "./validacao";

const ERRO_SALVAR = "Não foi possível salvar a viagem agora. Tente novamente.";

/** Confere a sessão no servidor em cada ação (regra 03). */
async function clienteDaSessao() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

/** Cria a viagem para a conta logada; o user_id vem do banco (RN-07). */
export async function criarViagemAction(
  _estado: EstadoFormularioViagem,
  formData: FormData
): Promise<EstadoFormularioViagem> {
  const { supabase } = await clienteDaSessao();
  const valores = lerValoresFormulario(formData);
  const resultado = validarViagem(valores);
  if (!resultado.ok) return { erro: resultado.erro, valores };

  const { data, error } = await supabase
    .from("viagens")
    .insert(resultado.dados)
    .select("id")
    .single();

  if (error || !data) return { erro: ERRO_SALVAR, valores };

  revalidatePath("/");
  redirect(`/viagens/${data.id}`);
}

/** Edita a viagem (RN-24). O id vem da página (bind), nunca de um campo editável. */
export async function editarViagemAction(
  id: string,
  _estado: EstadoFormularioViagem,
  formData: FormData
): Promise<EstadoFormularioViagem> {
  const { supabase, user } = await clienteDaSessao();
  const valores = lerValoresFormulario(formData);
  if (!ehUuid(id)) return { erro: "Viagem não encontrada.", valores };

  // A data de início salva decide se a regra "não antes de hoje" se aplica (RN-04, pergunta 7).
  const { data: original, error: erroOriginal } = await supabase
    .from("viagens")
    .select("data_inicio")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (erroOriginal) return { erro: ERRO_SALVAR, valores };
  if (!original) return { erro: "Viagem não encontrada.", valores };

  const resultado = validarViagem(valores, {
    dataInicioOriginal: original.data_inicio,
  });
  if (!resultado.ok) return { erro: resultado.erro, valores };

  const { data, error } = await supabase
    .from("viagens")
    .update(resultado.dados)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");

  if (error) return { erro: ERRO_SALVAR, valores };
  if (!data || data.length === 0) return { erro: "Viagem não encontrada.", valores };

  revalidatePath("/");
  revalidatePath(`/viagens/${id}`);
  redirect(`/viagens/${id}`);
}

/** Apaga a viagem; orçamentos e gastos vão junto pela cascata do banco (RN-25). */
export async function apagarViagemAction(id: string): Promise<{ erro?: string }> {
  const { supabase, user } = await clienteDaSessao();
  if (!ehUuid(id)) return { erro: "Viagem não encontrada." };

  const { data, error } = await supabase
    .from("viagens")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");

  if (error || !data || data.length === 0) {
    return { erro: "Não foi possível apagar a viagem agora." };
  }

  revalidatePath("/");
  redirect("/");
}
