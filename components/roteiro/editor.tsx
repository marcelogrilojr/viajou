"use client";
import {useRef,useState,useTransition} from "react";
import {alterar} from "@/lib/roteiro/actions";
import type {Atividade,Item} from "@/lib/roteiro/consultas";
import {categorias,periodos,rotulo} from "@/lib/roteiro/constantes";
import {botao,destaque,caixa} from "./geracao";

type Props={viagem:string;dias:string[];item?:Atividade|Item;tipo:"atividade"|"mala";data?:string;periodo?:string};
const campo="mt-1 block min-h-11 w-full rounded-lg border border-slate-400 p-2";

export function Editor({viagem,dias,item,tipo,data,periodo}:Props) {
  const ref=useRef<HTMLDialogElement>(null);
  const [apagar,confirmar]=useState(false);
  const [erro,avisar]=useState("");
  const [pendente,iniciar]=useTransition();
  const atividade=item && "data" in item ? item : null;
  const titulo=item?"Editar":tipo==="atividade"?"Acrescentar atividade":"Acrescentar item da mala";
  function abrir(remover:boolean) {
    confirmar(remover);
    avisar("");
    ref.current?.showModal();
  }
  return <div className="flex flex-wrap gap-2 py-1">
    <button className={botao} onClick={()=>abrir(false)}>{titulo}</button>
    {item && <button className={botao+" text-red-800"} onClick={()=>abrir(true)}>Apagar</button>}
    <dialog className={caixa} ref={ref} aria-label={apagar?"Apagar":titulo}
      onCancel={e=>{if(pendente)e.preventDefault()}} onClose={()=>ref.current?.querySelector("form")?.reset()}>
      <form className="space-y-4" onSubmit={e=>{
        e.preventDefault();
        const form=new FormData(e.currentTarget);
        iniciar(async()=>{
          try {
            const msg=await alterar(viagem,tipo,item?.id??null,apagar?"apagar":"salvar",form);
            if(msg) avisar(msg); else ref.current?.close();
          } catch {avisar("Falha ao salvar. Tente de novo.")}
        });
      }}>
        <h3 className="text-lg font-bold">{apagar?(atividade?"Apagar esta atividade?":"Apagar este item?"):titulo}</h3>
        {!apagar && tipo==="atividade" && <>
          <label className="block">Título<input className={campo} name="titulo" required maxLength={80} defaultValue={atividade?.titulo}/></label>
          <label className="block">Descrição (opcional)<textarea className={campo} name="descricao" maxLength={200} defaultValue={atividade?.descricao??""}/></label>
          <label className="block">Data<input className={campo} name="data" type="date" required min={dias[0]} max={dias.at(-1)} defaultValue={atividade?.data??data??dias[0]}/></label>
          <label className="block">Período<select className={campo} name="periodo" defaultValue={atividade?.periodo??periodo}>{periodos.map(p=><option key={p} value={p}>{rotulo(p)}</option>)}</select></label>
        </>}
        {!apagar && tipo==="mala" && <>
          <label className="block">Nome<input className={campo} name="nome" required maxLength={60} defaultValue={item && "nome" in item ? item.nome : ""}/></label>
          <label className="block">Categoria<select className={campo} name="categoria" defaultValue={item && "categoria" in item ? item.categoria : undefined}>{categorias.map(c=><option key={c} value={c}>{rotulo(c)}</option>)}</select></label>
        </>}
        {erro && <p role="alert" className="text-red-800">{erro}</p>}
        <div className="flex gap-2"><button className={destaque} disabled={pendente}>{pendente?"Salvando…":apagar?"Apagar":"Salvar"}</button>
        <button className={botao} disabled={pendente} type="button" onClick={()=>ref.current?.close()}>Cancelar</button></div>
      </form>
    </dialog>
  </div>;
}

export function Marcar({item,viagem}:{item:Item;viagem:string}) {
  const [pendente,iniciar]=useTransition();
  const [erro,avisar]=useState("");
  return <>
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="checkbox" className="size-5 shrink-0" disabled={pendente}
        checked={pendente?!item.marcado:item.marcado} onChange={e=>{
          const dados=new FormData();
          dados.set("marcado",e.target.checked?"sim":"nao");
          iniciar(async()=>{
            try {avisar(await alterar(viagem,"mala",item.id,"marcar",dados))}
            catch {avisar("Não foi possível salvar a marcação.")}
          });
        }}/>
      <span className={item.marcado?"line-through":""}>{item.nome}</span>
    </label>
    {erro && <p role="alert">{erro}</p>}
  </>;
}
