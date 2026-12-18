// Qual dado de clima mostrar (spec 002, RN-10 a RN-15). Sem rede: só decide datas.
import {
  listarDias,
  mesmoDiaAnoAnterior,
  somarDias,
} from "@/lib/datas";

/** A previsão vai até hoje + 15 (16 dias contando hoje), conferido na API em 18/12/2026. */
export const DIAS_DE_PREVISAO_A_FRENTE = 15;
/** Para trás, a previsão devolve no máximo 92 dias (past_days máximo na documentação). */
export const DIAS_DE_PREVISAO_PARA_TRAS = 92;

export type DiaHistorico = {
  /** Dia da viagem. */
  dataViagem: string;
  /** Mesmo dia um ano antes (29/02 vira 28/02). */
  dataHistorico: string;
};

export type FonteClima =
  | {
      tipo: "previsao";
      /** Primeiro dia pedido à API (pode ser depois do início da viagem se ela começou há mais de 92 dias). */
      inicio: string;
      fim: string;
      /** Dias da viagem anteriores a `inicio`, mostrados como "sem dado". */
      diasSemDado: string[];
    }
  | {
      tipo: "historico";
      /** Período pedido à API de histórico (um ano antes). */
      inicio: string;
      fim: string;
      dias: DiaHistorico[];
      /** Caso de fronteira (RN-13): data em que a viagem inteira entra no alcance da previsão. */
      previsaoAPartirDe: string | null;
      /** A viagem tem 29/02 e o histórico usou 28/02 (RN-15). */
      ajustadoDe29Fev: boolean;
    }
  | {
      /** Viagem que terminou antes do alcance da previsão para trás: nenhum dado disponível. */
      tipo: "sem-dados";
    };

/**
 * Datas sempre AAAA-MM-DD; comparar como texto respeita a ordem do calendário.
 * `hoje` vem calculado no fuso do destino (T5).
 */
export function decidirFonteClima(
  dataInicio: string,
  dataFim: string,
  hoje: string
): FonteClima {
  const limiteAFrente = somarDias(hoje, DIAS_DE_PREVISAO_A_FRENTE);
  const limiteParaTras = somarDias(hoje, -DIAS_DE_PREVISAO_PARA_TRAS);

  // RN-11: todos os dias até hoje + 15 → previsão.
  if (dataFim <= limiteAFrente) {
    if (dataFim < limiteParaTras) {
      return { tipo: "sem-dados" };
    }
    const inicio = dataInicio < limiteParaTras ? limiteParaTras : dataInicio;
    const diasSemDado =
      inicio === dataInicio
        ? []
        : listarDias(dataInicio, somarDias(inicio, -1));
    return { tipo: "previsao", inicio, fim: dataFim, diasSemDado };
  }

  // RN-12 e RN-13: algum dia além de hoje + 15 → só o histórico da viagem inteira.
  const dias = listarDias(dataInicio, dataFim).map((dataViagem) => ({
    dataViagem,
    dataHistorico: mesmoDiaAnoAnterior(dataViagem).data,
  }));
  const fronteira = dataInicio <= limiteAFrente;

  return {
    tipo: "historico",
    inicio: dias[0].dataHistorico,
    fim: dias[dias.length - 1].dataHistorico,
    dias,
    previsaoAPartirDe: fronteira
      ? somarDias(dataFim, -DIAS_DE_PREVISAO_A_FRENTE)
      : null,
    ajustadoDe29Fev: dias.some(
      (dia) => mesmoDiaAnoAnterior(dia.dataViagem).ajustadoDe29Fev
    ),
  };
}
