// Feriados do período e emendas (spec 002, RN-16 a RN-19). Sem rede.
import { formatarDiaMes, indiceDiaDaSemana, somarDias } from "@/lib/datas";

export type Feriado = {
  data: string;
  nome: string;
};

export type Emenda =
  | { tipo: "emenda"; ponte: string; diaDaPonte: "segunda" | "sexta" }
  | { tipo: "prolongado" }
  | null;

/** Anos que o período toca; dois se a viagem atravessa a virada do ano (RN-17). */
export function anosDoPeriodo(inicio: string, fim: string) {
  const anoInicio = Number(inicio.slice(0, 4));
  const anoFim = Number(fim.slice(0, 4));
  return Array.from({ length: anoFim - anoInicio + 1 }, (_, i) => anoInicio + i);
}

/** Só os feriados entre início e fim, inclusive, em ordem de data (RN-17 e pergunta 4). */
export function feriadosNoPeriodo(feriados: Feriado[], inicio: string, fim: string) {
  return feriados
    .filter((feriado) => feriado.data >= inicio && feriado.data <= fim)
    .sort((a, b) => a.data.localeCompare(b.data));
}

/** Terça ou quinta → dá para emendar; segunda ou sexta → feriado prolongado (RN-19). */
export function classificarEmenda(data: string): Emenda {
  switch (indiceDiaDaSemana(data)) {
    case 2:
      return { tipo: "emenda", ponte: somarDias(data, -1), diaDaPonte: "segunda" };
    case 4:
      return { tipo: "emenda", ponte: somarDias(data, 1), diaDaPonte: "sexta" };
    case 1:
    case 5:
      return { tipo: "prolongado" };
    default:
      return null;
  }
}

export function textoEmenda(emenda: Emenda) {
  if (!emenda) return null;
  if (emenda.tipo === "prolongado") return "feriado prolongado";
  return `dá para emendar (${emenda.diaDaPonte}, ${formatarDiaMes(emenda.ponte)})`;
}
