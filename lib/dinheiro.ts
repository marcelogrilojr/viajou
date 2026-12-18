// Dinheiro em reais no padrão brasileiro (regra 05).

/** Maior valor que cabe em numeric(12,2). */
export const VALOR_MAXIMO_REAIS = 9_999_999_999.99;

const formatoReais = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** 7500 → "R$ 7.500,00". */
export function formatarReais(valor: number) {
  return formatoReais.format(valor);
}

/**
 * Lê um valor digitado no formato brasileiro: "7.500,00", "7500", "7500,5" ou "R$ 7.500,00".
 * Devolve null se o texto não for um valor válido com até 2 casas decimais.
 */
export function lerReais(texto: string): number | null {
  const limpo = texto.trim().replace(/^R\$/, "").replace(/\s/g, "");
  const comMilhar = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/;
  const semMilhar = /^\d+(,\d{1,2})?$/;
  if (!comMilhar.test(limpo) && !semMilhar.test(limpo)) {
    return null;
  }
  const valor = Number(limpo.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(valor) ? Math.round(valor * 100) / 100 : null;
}

/**
 * Valor de um gasto em qualquer moeda, no mesmo formato brasileiro de lerReais
 * (ex.: "25.000,00" pesos). Até 2 casas: cabe em numeric(12,2) (spec 003, RN-05).
 */
export function lerValor(texto: string): number | null {
  return lerReais(texto.replace(/^[A-Z]{3}/, ""));
}

/** Casas de uma taxa de câmbio no banco: numeric(18,8) (regra 02). */
const CASAS_TAXA = 8;
const ESCALA_TAXA = BigInt(10) ** BigInt(CASAS_TAXA);

/** Arredonda a taxa às 8 casas que o banco guarda. */
export function arredondarTaxa(taxa: number) {
  return Number(taxa.toFixed(CASAS_TAXA));
}

/**
 * Cotação digitada à mão (RN-11): reais por 1 unidade, com vírgula e até 8 casas
 * (ex.: "0,0046" ou "6,1234"). Devolve null se não for um número maior que zero.
 */
export function lerCotacao(texto: string): number | null {
  const limpo = texto.trim().replace(/^R\$/, "").replace(/\s/g, "");
  if (!/^\d{1,10}(,\d{1,8})?$/.test(limpo)) return null;
  const taxa = Number(limpo.replace(",", "."));
  return Number.isFinite(taxa) && taxa > 0 ? taxa : null;
}

/**
 * valor × taxa em reais, arredondado a 2 casas (RN-09).
 * A conta é feita em inteiros (centavos × taxa com 8 casas) para não sofrer
 * com a imprecisão da vírgula flutuante; arredonda meio para cima uma única vez.
 */
export function converterParaReais(valor: number, taxa: number) {
  const centavos = BigInt(Math.round(valor * 100));
  const taxaInteira = BigInt(Math.round(arredondarTaxa(taxa) * Number(ESCALA_TAXA)));
  const produto = centavos * taxaInteira;
  const resultado = (produto + ESCALA_TAXA / BigInt(2)) / ESCALA_TAXA;
  return Number(resultado) / 100;
}

const formatoCotacao = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

/** Só o valor da cotação com 4 casas: 0.0046 → "R$ 0,0046" (RN-10A). */
export function formatarTaxa(taxa: number) {
  return formatoCotacao.format(taxa);
}

/** "1 ARS = R$ 0,0046": sempre por 1 unidade, com 4 casas (RN-10A). */
export function formatarCotacao(moeda: string, taxa: number) {
  return `1 ${moeda} = ${formatarTaxa(taxa)}`;
}

/** 25000 + "ARS" → "ARS 25.000,00" (valor original de um gasto). */
export function formatarValorEmMoeda(valor: number, moeda: string) {
  if (moeda === "BRL") return formatarReais(valor);
  return `${moeda} ${reaisParaCampo(valor)}`;
}

/** 7500 → "7.500,00", para preencher o campo na edição. */
export function reaisParaCampo(valor: number) {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}
