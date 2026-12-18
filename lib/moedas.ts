// Moedas aceitas na fase 1 (spec 001, RN-07) e sugestão por país (spec 002, RN-06).

export const MOEDAS = ["BRL", "ARS", "CLP", "UYU", "USD", "EUR"] as const;

export type Moeda = (typeof MOEDAS)[number];

export const NOMES_MOEDAS: Record<Moeda, string> = {
  BRL: "Real brasileiro (BRL)",
  ARS: "Peso argentino (ARS)",
  CLP: "Peso chileno (CLP)",
  UYU: "Peso uruguaio (UYU)",
  USD: "Dólar americano (USD)",
  EUR: "Euro (EUR)",
};

/** Países da zona do euro, conforme a tabela aprovada na spec 002 (RN-06). */
const ZONA_DO_EURO = [
  "AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR",
  "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK",
];

const MOEDA_POR_PAIS: Record<string, Moeda> = {
  AR: "ARS",
  CL: "CLP",
  UY: "UYU",
  BR: "BRL",
  US: "USD",
  ...Object.fromEntries(ZONA_DO_EURO.map((pais) => [pais, "EUR" as const])),
};

export function ehMoeda(valor: string): valor is Moeda {
  return (MOEDAS as readonly string[]).includes(valor);
}

/** Moeda sugerida para o código do país (ISO de 2 letras), ou null se o país não está na tabela. */
export function sugerirMoeda(codigoPais: string): Moeda | null {
  return MOEDA_POR_PAIS[codigoPais.toUpperCase()] ?? null;
}
