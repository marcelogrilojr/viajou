// As 5 categorias fixas da spec 001 (spec 003, RN-01), na ordem usada em telas e gráficos.

export const CATEGORIAS = [
  "hospedagem",
  "transporte",
  "comida",
  "passeios",
  "compras",
] as const;

export type Categoria = (typeof CATEGORIAS)[number];

export const NOMES_CATEGORIAS: Record<Categoria, string> = {
  hospedagem: "Hospedagem",
  transporte: "Transporte",
  comida: "Comida",
  passeios: "Passeios",
  compras: "Compras",
};

export function ehCategoria(valor: string): valor is Categoria {
  return (CATEGORIAS as readonly string[]).includes(valor);
}
