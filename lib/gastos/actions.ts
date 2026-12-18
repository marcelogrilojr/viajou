"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { buscarCotacaoNaData } from "@/lib/apis/frankfurter";
import { hojeNoFuso } from "@/lib/datas";
import { createClient } from "@/lib/supabase/server";
import { buscarViagem } from "@/lib/viagens/consultas";
import type { Viagem } from "@/lib/viagens/tipos";
import { CATEGORIAS } from "./categorias";
import { buscarGasto } from "./consultas";
import { decidirCotacao, type CotacaoGuardada } from "./cotacao";
import type {
  EstadoFormularioGasto,
  EstadoFormularioOrcamento,
  ValoresFormularioGasto,
} from "./tipos";
import {
  ERRO_MENOS_DE_UM_CENTAVO,
  lerValoresGasto,
  lerValoresOrcamento,
  validarCotacaoManual,
  validarGasto,
  validarOrcamento,
  valorEmReaisValido,
  type DadosGasto,
} from "./validacao";

const ERRO_SALVAR_GASTO = "Não foi possível salvar o gasto agora. Tente novamente.";
const ERRO_COTACAO =
  "Não foi possível buscar a cotação agora. Tente de novo ou informe a cotação manualmente.";

// Server Actions da spec 003. Cada uma confere a sessão (regra 03) e a viagem da conta;
// o user_id nunca vem do formulário: o banco preenche com auth.uid() (regra 02).

function revalidarViagem(viagemId: string) {
  revalidatePath(`/viagens/${viagemId}`);
  revalidatePath(`/viagens/${viagemId}/gastos`);
}

/** Salva o orçamento por categoria (RN-02 a RN-04). Campo esvaziado apaga o planejado. */
export async function salvarOrcamentoAction(
  viagemId: string,
  _estado: EstadoFormularioOrcamento,
  formData: FormData
): Promise<EstadoFormularioOrcamento> {
  const valores = lerValoresOrcamento(formData);
  const resultado = validarOrcamento(valores);
  if (!resultado.ok) return { erro: resultado.erro, campo: resultado.campo, valores };

  let viagem;
  try {
    viagem = await buscarViagem(viagemId);
  } catch {
    return { erro: "Não foi possível salvar agora. Tente novamente.", valores };
  }
  if (!viagem) return { erro: "Viagem não encontrada.", valores };

  const supabase = await createClient();
  const preenchidas = CATEGORIAS.filter((c) => resultado.dados[c] !== null);
  const vazias = CATEGORIAS.filter((c) => resultado.dados[c] === null);

  if (preenchidas.length > 0) {
    const { error } = await supabase.from("orcamentos_categoria").upsert(
      preenchidas.map((categoria) => ({
        viagem_id: viagem.id,
        categoria,
        valor_planejado_brl: resultado.dados[categoria],
      })),
      { onConflict: "viagem_id,categoria" }
    );
    if (error) return { erro: "Não foi possível salvar agora. Tente novamente.", valores };
  }

  if (vazias.length > 0) {
    const { error } = await supabase
      .from("orcamentos_categoria")
      .delete()
      .eq("viagem_id", viagem.id)
      .in("categoria", vazias);
    if (error) return { erro: "Não foi possível salvar agora. Tente novamente.", valores };
  }

  revalidarViagem(viagem.id);
  redirect(`/viagens/${viagem.id}`);
}

// ---------------- Gastos (RN-05 a RN-15) ----------------

type Cambio = {
  taxa_cambio_para_brl: number;
  data_cotacao: string | null;
  cotacao_manual: boolean;
};

/**
 * Decide e obtém a cotação do gasto (RN-08 a RN-11, RN-13). Só o servidor calcula a taxa e o
 * valor em reais; do navegador só vem a cotação manual, quando a Frankfurter falhou (decisão 8).
 */
async function obterCambio(
  dados: DadosGasto,
  valores: ValoresFormularioGasto,
  viagem: Viagem,
  guardado?: CotacaoGuardada
): Promise<{ ok: true; cambio: Cambio } | { ok: false; estado: EstadoFormularioGasto }> {
  const decisao = decidirCotacao(
    { moeda: dados.moeda_original, dataGasto: dados.data_gasto },
    guardado
  );

  if (decisao.tipo === "reais") {
    return { ok: true, cambio: { taxa_cambio_para_brl: 1, data_cotacao: null, cotacao_manual: false } };
  }
  if (decisao.tipo === "manter") {
    return {
      ok: true,
      cambio: {
        taxa_cambio_para_brl: decisao.taxa,
        data_cotacao: decisao.dataCotacao,
        cotacao_manual: decisao.manual,
      },
    };
  }

  // RN-11: com a cotação manual preenchida (depois de uma falha), ela vale e é marcada.
  if (valores.cotacaoManual !== "") {
    const manual = validarCotacaoManual(valores.cotacaoManual);
    if (!manual.ok) {
      return {
        ok: false,
        estado: { erro: manual.erro, campo: "cotacaoManual", valores, precisaCotacaoManual: true },
      };
    }
    return {
      ok: true,
      cambio: { taxa_cambio_para_brl: manual.taxa, data_cotacao: null, cotacao_manual: true },
    };
  }

  try {
    const hoje = hojeNoFuso(viagem.fuso_horario);
    const cotacao = await buscarCotacaoNaData(dados.moeda_original, dados.data_gasto, hoje);
    return {
      ok: true,
      cambio: {
        taxa_cambio_para_brl: cotacao.taxa,
        data_cotacao: cotacao.dataCotacao,
        cotacao_manual: false,
      },
    };
  } catch {
    return { ok: false, estado: { erro: ERRO_COTACAO, valores, precisaCotacaoManual: true } };
  }
}

/** Valida, converte e monta a linha do gasto. */
async function prepararGasto(
  valores: ValoresFormularioGasto,
  viagem: Viagem,
  guardado?: CotacaoGuardada
) {
  const validacao = validarGasto(valores, {
    moedaViagem: viagem.moeda_destino,
    fusoViagem: viagem.fuso_horario,
    moedaAtualDoGasto: guardado?.moeda as Viagem["moeda_destino"] | undefined,
  });
  if (!validacao.ok) {
    return {
      ok: false as const,
      estado: {
        erro: validacao.erro,
        campo: validacao.campo,
        valores,
        precisaCotacaoManual: valores.cotacaoManual !== "",
      },
    };
  }

  const cambio = await obterCambio(validacao.dados, valores, viagem, guardado);
  if (!cambio.ok) return { ok: false as const, estado: cambio.estado };

  // RN-12: o valor em reais precisa dar pelo menos R$ 0,01.
  const valorBrl = valorEmReaisValido(
    validacao.dados.valor_original,
    cambio.cambio.taxa_cambio_para_brl
  );
  if (valorBrl === null) {
    return {
      ok: false as const,
      estado: {
        erro: ERRO_MENOS_DE_UM_CENTAVO,
        campo: "valor" as const,
        valores,
        precisaCotacaoManual: valores.cotacaoManual !== "",
      },
    };
  }

  return {
    ok: true as const,
    linha: { ...validacao.dados, ...cambio.cambio, valor_brl: valorBrl },
  };
}

/** Lança um gasto na viagem (RN-05 a RN-12). */
export async function criarGastoAction(
  viagemId: string,
  _estado: EstadoFormularioGasto,
  formData: FormData
): Promise<EstadoFormularioGasto> {
  const valores = lerValoresGasto(formData);
  let viagem: Viagem | null;
  try {
    viagem = await buscarViagem(viagemId);
  } catch {
    return { erro: ERRO_SALVAR_GASTO, valores };
  }
  if (!viagem) return { erro: "Viagem não encontrada.", valores };

  const preparado = await prepararGasto(valores, viagem);
  if (!preparado.ok) return preparado.estado;

  const supabase = await createClient();
  const { error } = await supabase
    .from("gastos")
    .insert({ ...preparado.linha, viagem_id: viagem.id });
  if (error) return { erro: ERRO_SALVAR_GASTO, valores };

  revalidarViagem(viagem.id);
  redirect(`/viagens/${viagem.id}/gastos`);
}

/** Edita um gasto (RN-13, RN-06A). Os ids vêm da página (bind), nunca de um campo editável. */
export async function editarGastoAction(
  viagemId: string,
  gastoId: string,
  _estado: EstadoFormularioGasto,
  formData: FormData
): Promise<EstadoFormularioGasto> {
  const valores = lerValoresGasto(formData);
  let viagem: Viagem | null;
  let gasto;
  try {
    viagem = await buscarViagem(viagemId);
    gasto = viagem ? await buscarGasto(viagem.id, gastoId) : null;
  } catch {
    return { erro: ERRO_SALVAR_GASTO, valores };
  }
  if (!viagem || !gasto) return { erro: "Gasto não encontrado.", valores };

  const preparado = await prepararGasto(valores, viagem, {
    moeda: gasto.moeda_original,
    dataGasto: gasto.data_gasto,
    taxa: gasto.taxa_cambio_para_brl,
    dataCotacao: gasto.data_cotacao,
    manual: gasto.cotacao_manual,
  });
  if (!preparado.ok) return preparado.estado;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gastos")
    .update(preparado.linha)
    .eq("id", gasto.id)
    .eq("viagem_id", viagem.id)
    .select("id");
  if (error) return { erro: ERRO_SALVAR_GASTO, valores };
  if (!data || data.length === 0) return { erro: "Gasto não encontrado.", valores };

  revalidarViagem(viagem.id);
  redirect(`/viagens/${viagem.id}/gastos`);
}

/** Apaga um gasto, depois da confirmação na tela (RN-14). */
export async function apagarGastoAction(
  viagemId: string,
  gastoId: string
): Promise<{ erro?: string }> {
  let gasto;
  try {
    gasto = await buscarGasto(viagemId, gastoId);
  } catch {
    return { erro: "Não foi possível apagar o gasto agora." };
  }
  if (!gasto) return { erro: "Gasto não encontrado." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gastos")
    .delete()
    .eq("id", gasto.id)
    .eq("viagem_id", viagemId)
    .select("id");
  if (error || !data || data.length === 0) {
    return { erro: "Não foi possível apagar o gasto agora." };
  }

  revalidarViagem(viagemId);
  redirect(`/viagens/${viagemId}/gastos`);
}
