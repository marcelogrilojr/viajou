// Cores do painel (spec 003, decisão técnica 10; regra 05: planejado sempre azul, real sempre laranja).
// Conferidas em 18/12/2026 com o validador de paleta (dataviz), modo claro, fundo #ffffff:
// - azul × laranja: faixa de luminosidade, croma, separação para daltonismo (ΔE 26,6) e visão normal (ΔE 35,2) OK;
// - laranja com contraste 2,88:1 (aviso) → os valores também ficam em "Ver como tabela" e no tooltip;
// - câmbio: série única, sozinha no próprio gráfico; cinza-azulado com contraste 7,58:1.
export const CORES_PAINEL = {
  planejado: "#257de0", // azul (slot 1 da paleta validada)
  real: "#f47230", // laranja (slot 2 da paleta validada)
  cambio: "#475569", // cinza-azulado (neutro: não é planejado nem real)
  grade: "#e2e8f0",
  eixo: "#64748b",
} as const;
