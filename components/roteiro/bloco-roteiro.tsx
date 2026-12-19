import {listarItens} from "@/lib/roteiro/consultas";
import {hojeNoFuso,listarDias} from "@/lib/datas";
import {climaDosDias} from "@/lib/roteiro/clima-do-dia";
import type {Viagem} from "@/lib/viagens/tipos";
import {Roteiro} from "./roteiro";

export async function BlocoRoteiro({viagem:v}:{viagem:Viagem}) {
  const itens=await listarItens(v.id).catch(()=>null);
  if (!itens) return <section id="roteiro" role="alert">Não foi possível carregar o roteiro e a mala. <a href="" className="underline">Tentar de novo</a></section>;
  const hoje=hojeNoFuso(v.fuso_horario);
  const dias=listarDias(v.data_inicio,v.data_fim);
  const clima=itens.atividades.length ? await climaDosDias(v,dias,hoje).catch(()=>[]) : [];
  return <Roteiro {...itens} id={v.id} dias={dias} clima={clima}
    interessesSalvos={v.interesses??[]} estiloSalvo={v.estilo??""} terminou={v.data_fim<hoje}/>;
}
