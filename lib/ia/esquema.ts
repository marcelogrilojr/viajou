import {z} from "zod";
import {categorias, periodos} from "@/lib/roteiro/constantes";

export const atividade = z.object({
  data: z.iso.date(), periodo: z.enum(periodos),
  titulo: z.string().trim().min(1).max(80),
  descricao: z.string().trim().max(200),
});
export const itemMala = z.object({
  nome: z.string().trim().min(1).max(60), categoria: z.enum(categorias),
});
export const esquema = z.object({
  atividades: z.array(atividade.extend({descricao: atividade.shape.descricao.min(1)})),
  mala: z.array(itemMala),
});
export type Sugestoes = z.infer<typeof esquema>;
