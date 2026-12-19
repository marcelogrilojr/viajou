export const interesses = ["Museus e cultura","Natureza e parques","Gastronomia","Vida noturna","Compras","História e arquitetura","Praia","Esporte e aventura"] as const;
export const estilos = ["cultural","aventura","relaxante","festa"] as const;
export const periodos = ["manha","tarde","noite"] as const;
export const categorias = ["roupas","higiene","documentos","eletronicos","outros"] as const;
export function rotulo(valor: string) {
  if (valor === "manha") return "Manhã";
  if (valor === "eletronicos") return "Eletrônicos";
  return valor[0].toUpperCase()+valor.slice(1);
}
