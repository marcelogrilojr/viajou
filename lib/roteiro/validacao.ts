import {z} from "zod";
import {esquema, atividade, itemMala} from "@/lib/ia/esquema";
import {interesses, estilos} from "./constantes";

export const preferencias = z.object({
  interesses:z.array(z.enum(interesses)).min(1).max(5).refine(lista=>new Set(lista).size===lista.length),
  estilo:z.enum(estilos)
});

export function formulario(tipo:"atividade"|"mala", inicio:string, fim:string) {
  return tipo==="mala" ? itemMala : atividade.refine(a=>a.data>=inicio && a.data<=fim,{path:["data"]});
}

export function normalizar(valor:unknown, dias:string[]) {
  const r=esquema.safeParse(valor);
  if (!r.success) return null;
  const permitidos=new Set(dias);
  const atividades=r.data.atividades.filter(a=>permitidos.has(a.data));
  const vistos=new Set<string>();
  const mala=r.data.mala.filter(item=>{
    const nome=item.nome.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"");
    if (vistos.has(nome)) return false;
    vistos.add(nome);
    return true;
  });
  return atividades.length && mala.length ? {atividades,mala} : null;
}
