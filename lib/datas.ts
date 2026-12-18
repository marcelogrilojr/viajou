// Datas sempre como texto AAAA-MM-DD (regra 04), sem converter para o fuso do Brasil.
// As contas usam UTC só como régua de dias, então nunca deslocam um dia.

const UM_DIA_MS = 86_400_000;
const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;
const DIAS_DA_SEMANA = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
] as const;

function paraUTC(data: string) {
  const [ano, mes, dia] = data.split("-").map(Number);
  return Date.UTC(ano, mes - 1, dia);
}

function deUTC(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Confere o formato AAAA-MM-DD e se o dia existe no calendário (ex.: rejeita 2027-02-30). */
export function ehDataValida(data: string) {
  return FORMATO_DATA.test(data) && deUTC(paraUTC(data)) === data;
}

/** Confere se o fuso é um nome IANA aceito (ex.: "America/Argentina/Buenos_Aires"). */
export function ehFusoValido(fuso: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: fuso });
    return true;
  } catch {
    return false;
  }
}

/** "Hoje" no fuso do destino (T5), como AAAA-MM-DD. */
export function hojeNoFuso(fuso: string, agora: Date = new Date()) {
  // en-CA formata como AAAA-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: fuso,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

export function somarDias(data: string, dias: number) {
  return deUTC(paraUTC(data) + dias * UM_DIA_MS);
}

/** Quantos dias vão de `de` até `ate` (negativo se `ate` for antes). */
export function diferencaEmDias(de: string, ate: string) {
  return Math.round((paraUTC(ate) - paraUTC(de)) / UM_DIA_MS);
}

/** Todos os dias de `inicio` a `fim`, inclusive. */
export function listarDias(inicio: string, fim: string) {
  const total = diferencaEmDias(inicio, fim);
  return Array.from({ length: total + 1 }, (_, i) => somarDias(inicio, i));
}

/** Mesmo dia um ano antes; 29/02 vira 28/02 quando o ano anterior não tem esse dia (RN-15). */
export function mesmoDiaAnoAnterior(data: string) {
  const [ano, mes, dia] = data.split("-");
  const candidata = `${Number(ano) - 1}-${mes}-${dia}`;
  if (ehDataValida(candidata)) {
    return { data: candidata, ajustadoDe29Fev: false };
  }
  return { data: `${Number(ano) - 1}-02-28`, ajustadoDe29Fev: true };
}

/** dd/mm/aaaa (regra 05). */
export function formatarData(data: string) {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

/** dd/mm, para textos curtos como o dia da emenda. */
export function formatarDiaMes(data: string) {
  const [, mes, dia] = data.split("-");
  return `${dia}/${mes}`;
}

/** 0 = domingo ... 6 = sábado. */
export function indiceDiaDaSemana(data: string) {
  return new Date(paraUTC(data)).getUTCDay();
}

export function diaDaSemana(data: string) {
  return DIAS_DA_SEMANA[indiceDiaDaSemana(data)];
}
