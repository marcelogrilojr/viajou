// Decide o que fazer com a cotação ao salvar um gasto (spec 003, RN-08, RN-09, RN-13).
// Regra pura: não chama a API, só diz se é preciso chamá-la.

/** O que já está guardado de um gasto, para a edição. */
export type CotacaoGuardada = {
  moeda: string;
  dataGasto: string;
  taxa: number;
  dataCotacao: string | null;
  manual: boolean;
};

export type DecisaoCotacao =
  /** Gasto em reais: taxa 1, sem API (RN-08). */
  | { tipo: "reais" }
  /** Buscar na Frankfurter a cotação da data do gasto (RN-09). */
  | { tipo: "buscar" }
  /** Reaproveitar a taxa guardada; o valor em reais é recalculado com ela (RN-13). */
  | { tipo: "manter"; taxa: number; dataCotacao: string | null; manual: boolean };

/** Dias que a Frankfurter volta para achar uma cotação (RN-10). */
export const DIAS_MAXIMOS_SEM_COTACAO = 14;

/**
 * Numa série ordenada por data, a cotação mais recente até a data pedida, de no máximo
 * 14 dias antes: o mesmo critério da Frankfurter (RN-10). Usada na viagem de exemplo.
 */
export function cotacaoAteAData(
  serie: { data: string; taxa: number }[],
  data: string,
  limiteInferior: string
): { taxa: number; dataCotacao: string } | null {
  let achada: { data: string; taxa: number } | null = null;
  for (const ponto of serie) {
    if (ponto.data > data) break;
    achada = ponto;
  }
  if (!achada || achada.data < limiteInferior) return null;
  return { taxa: achada.taxa, dataCotacao: achada.data };
}

/**
 * Criação: busca (ou reais). Edição: só busca de novo se a data ou a moeda mudarem
 * (pergunta 2: a). Mudou só o valor, a descrição ou a categoria → mantém a taxa.
 */
export function decidirCotacao(
  novo: { moeda: string; dataGasto: string },
  guardado?: CotacaoGuardada
): DecisaoCotacao {
  if (novo.moeda === "BRL") return { tipo: "reais" };
  if (
    guardado &&
    guardado.moeda === novo.moeda &&
    guardado.dataGasto === novo.dataGasto
  ) {
    return {
      tipo: "manter",
      taxa: guardado.taxa,
      dataCotacao: guardado.dataCotacao,
      manual: guardado.manual,
    };
  }
  return { tipo: "buscar" };
}
