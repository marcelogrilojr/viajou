// Formatos dos eixos dos gráficos do painel (os tooltips usam formatarReais e formatarCotacao).

const reaisCompactos = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Marca do eixo Y em reais, curta para caber no celular: 2500 → "R$ 2,5 mil". */
export function reaisNoEixo(valor: number) {
  return reaisCompactos.format(valor);
}

const quatroCasas = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

/** Marca do eixo Y do câmbio, com 4 casas (RN-10A): 0.0035 → "0,0035". */
export function taxaNoEixo(valor: number) {
  return quatroCasas.format(valor);
}
