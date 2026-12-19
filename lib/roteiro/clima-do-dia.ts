import "server-only";
import {decidirFonteClima} from "@/lib/clima/regra";
import {buscarHistorico} from "@/lib/apis/open-meteo-historico";
import {buscarPrevisao} from "@/lib/apis/open-meteo-previsao";
import type {Viagem} from "@/lib/viagens/tipos";

export type Clima = { data:string; maxima:number; minima:number; chuva:number; historico:boolean; rotulo:string };

export async function climaDosDias(v: Viagem, dias:string[], hoje:string,
  fontes = {buscarHistorico, buscarPrevisao}): Promise<Clima[]> {
  if (!dias.length) return [];
  const f = decidirFonteClima(dias[0],dias[dias.length-1],hoje);
  if (f.tipo==="sem-dados") return [];
  const historico = f.tipo==="historico";
  const buscar = historico ? fontes.buscarHistorico : fontes.buscarPrevisao;
  const resultado = await buscar(v.latitude,v.longitude,v.fuso_horario,f.inicio,f.fim);
  const mapa = new Map(resultado.map(d=>[d.data,d] as const));
  return dias.map((data,i)=>{
    const d = mapa.get(f.tipo==="historico" ? f.dias[i].dataHistorico : data);
    if (!d || d.maxima==null || d.minima==null) throw Error("Clima incompleto");
    const chuva = "chuvaMm" in d ? d.chuvaMm : d.chanceChuva;
    if (chuva==null) throw Error("Chuva indisponível");
    return {data,maxima:d.maxima,minima:d.minima,chuva,historico,
      rotulo: chuva >= (historico ? 2 : 50) ? "chuvoso" : "sem chuva forte"};
  });
}
