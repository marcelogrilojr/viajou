"use client";
import {Geracao} from "./geracao";
import {Editor,Marcar} from "./editor";
import {categorias,periodos,rotulo} from "@/lib/roteiro/constantes";
import {formatarData,diaDaSemana} from "@/lib/datas";
import type {Atividade,Item} from "@/lib/roteiro/consultas";
import type {Clima} from "@/lib/roteiro/clima-do-dia";

type Props={id:string;dias:string[];clima:Clima[];atividades:Atividade[];mala:Item[];
  interessesSalvos:string[];estiloSalvo:string;terminou:boolean};

export function Roteiro(p:Props) {
  const vazio=!p.atividades.length && !p.mala.length;
  const temIA=[...p.atividades,...p.mala].some(i=>i.origem==="ia");
  const fora=p.atividades.filter(a=>!p.dias.includes(a.data));
  function selo(i:Atividade|Item) {
    return i.origem==="ia" && <span className="inline-block rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800">Sugestão da IA</span>;
  }
  function atividade(a:Atividade) {
    return <li className="space-y-1 border-t border-slate-200 py-2 [overflow-wrap:anywhere]" key={a.id}>
      <strong>{a.titulo}</strong> {selo(a)}
      <p>{a.descricao}</p>
      {!p.dias.includes(a.data) && <p>{formatarData(a.data)} · {rotulo(a.periodo)}</p>}
      <Editor viagem={p.id} dias={p.dias} tipo="atividade" item={a}/>
    </li>;
  }
  return <section id="roteiro" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
    <h2 className="text-xl font-bold">Roteiro e mala</h2>
    {vazio && <p>Ainda não há roteiro nem mala. Gere uma sugestão com IA ou acrescente a sua.</p>}
    {p.terminou && <p>Esta viagem já terminou.</p>}
    <Geracao {...p} regenerar={temIA}/>
    {temIA && <p className="text-sm text-slate-700">Sugestões geradas por IA. Confira horários e preços antes de ir.</p>}
    {vazio && <Editor viagem={p.id} dias={p.dias} tipo="atividade"/>}
    {!vazio && p.dias.map((data,i)=>{
      const tempo=p.clima[i];
      return <article key={data} className="space-y-2 rounded-xl bg-slate-50 p-3">
        <h3 className="font-bold">{formatarData(data)} · {diaDaSemana(data)}</h3>
        {tempo && <p className="text-sm">{tempo.historico?"Referência do ano anterior":"Previsão"} · Máx {tempo.maxima} °C · Mín {tempo.minima} °C · chuva {tempo.chuva}{tempo.historico?" mm":"%"}</p>}
        {periodos.map(periodo=><div key={periodo}>
          <h4 className="font-semibold text-blue-800">{rotulo(periodo)}</h4>
          <ul>{p.atividades.filter(a=>a.data===data&&a.periodo===periodo).map(atividade)}</ul>
          <Editor viagem={p.id} dias={p.dias} tipo="atividade" data={data} periodo={periodo}/>
        </div>)}
      </article>;
    })}
    {fora.length>0 && <div><h3 className="font-bold">Fora do período</h3><ul>{fora.map(atividade)}</ul></div>}
    <h3 className="text-lg font-bold">Mala</h3>
    <p aria-live="polite">{p.mala.filter(i=>i.marcado).length} de {p.mala.length} itens na mala</p>
    {categorias.map(cat=>{
      const itens=p.mala.filter(i=>i.categoria===cat);
      return itens.length>0 && <div key={cat}><h4 className="font-bold">{rotulo(cat)}</h4>
        {itens.map(item=><div key={item.id} className="border-b border-slate-200 py-2 [overflow-wrap:anywhere]">
          <Marcar viagem={p.id} item={item}/> {selo(item)}
          <Editor viagem={p.id} dias={p.dias} tipo="mala" item={item}/>
        </div>)}
      </div>;
    })}
    <Editor viagem={p.id} dias={p.dias} tipo="mala"/>
  </section>;
}
