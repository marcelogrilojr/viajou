/** Um dia do clima pronto para gráfico e tabela. */
export type LinhaClima = {
  /** Dia da viagem, AAAA-MM-DD. */
  data: string;
  /** Rótulo curto do eixo X (dd/mm). */
  rotulo: string;
  maxima: number | null;
  minima: number | null;
  /** % na previsão (chance de chuva) ou mm no histórico (chuva acumulada). */
  chuva: number | null;
};

export type TipoChuva = "chance" | "milimetros";

/** Cores validadas (dataviz, contraste e daltonismo) e fora do azul/laranja da regra 05. */
export const CORES_CLIMA = {
  maxima: "#dc2626", // vermelho
  minima: "#0891b2", // ciano
  chuva: "#4f46e5", // índigo
} as const;

export function formatarNumero(valor: number, casas = 1) {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: casas });
}

export function formatarChuva(valor: number | null, tipo: TipoChuva) {
  if (valor === null) return "sem dado";
  return tipo === "chance" ? `${formatarNumero(valor, 0)}%` : `${formatarNumero(valor)} mm`;
}

export function formatarTemperatura(valor: number | null) {
  return valor === null ? "sem dado" : `${formatarNumero(valor)} °C`;
}
