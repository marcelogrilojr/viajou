"use client";
import {useRef,useState,useTransition} from "react";
import {gerarAction,apagarSugestoes} from "@/lib/roteiro/actions";
import {estilos,interesses,rotulo} from "@/lib/roteiro/constantes";

export const botao="min-h-11 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-100 disabled:opacity-60";
export const destaque="min-h-11 rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:opacity-60";
export const caixa="m-auto max-h-[90dvh] w-[min(92vw,30rem)] space-y-4 overflow-y-auto rounded-2xl p-5 text-slate-900 backdrop:bg-slate-900/50";

export function Geracao({id,terminou,interessesSalvos,estiloSalvo,regenerar}:{
  id:string;terminou:boolean;interessesSalvos:string[];estiloSalvo:string;regenerar:boolean
}) {
  const ref=useRef<HTMLDialogElement>(null);
  const excluir=useRef<HTMLDialogElement>(null);
  const [pendente,iniciar]=useTransition();
  const [erro,avisar]=useState("");
  const [campo,validar]=useState("");
  const titulo=regenerar?"Gerar de novo":"Gerar roteiro e mala";
  function abrir(){
    ref.current?.querySelector("form")?.reset();
    validar("");
    ref.current?.showModal();
  }
  return <>
    <button className={destaque} disabled={terminou||pendente} onClick={abrir}>{pendente?"Gerando…":titulo}</button>
    {pendente && <p role="status">Gerando seu roteiro e sua mala… isso pode levar até 1 minuto.</p>}
    {regenerar && <Excluir id={id} refDialog={excluir} bloqueado={pendente}/>}
    {erro && <div role="alert" className="text-red-800">{erro} <button className={botao} disabled={terminou||pendente} onClick={abrir}>Tentar de novo</button></div>}
    <dialog ref={ref} className={caixa} aria-label={titulo}>
      <form key={JSON.stringify([interessesSalvos,estiloSalvo])} className="space-y-4" onSubmit={e=>{
        e.preventDefault();
        const dados=new FormData(e.currentTarget);
        const n=dados.getAll("interesses").length;
        if (n<1||n>5||!dados.get("estilo")) return validar("Escolha de 1 a 5 interesses e um estilo.");
        ref.current?.close();
        avisar("");
        iniciar(async()=>{
          try {avisar(await gerarAction(id,"",dados))}
          catch {avisar("Não foi possível concluir a geração. Confira sua conexão.")}
        });
      }}>
        <h3 className="text-xl font-bold">{titulo}</h3>
        {regenerar && <p className="rounded-xl bg-amber-50 p-3">Gerar de novo substitui as sugestões da IA (atividades e itens da mala). O que você escreveu continua. Itens da mala marcados que vieram da IA voltam desmarcados.</p>}
        <fieldset><legend className="font-semibold">Interesses (1 a 5)</legend>
          {interesses.map(i=><label key={i} className="flex min-h-11 items-center gap-2"><input type="checkbox" name="interesses" value={i} defaultChecked={interessesSalvos.includes(i)}/>{i}</label>)}
        </fieldset>
        <fieldset><legend className="font-semibold">Estilo da viagem</legend>
          {estilos.map(i=><label key={i} className="inline-flex min-h-11 items-center gap-2 pr-4"><input type="radio" name="estilo" value={i} defaultChecked={estiloSalvo===i}/>{rotulo(i)}</label>)}
        </fieldset>
        <p className="text-sm">Vamos enviar para a IA: destino, datas, interesses, estilo e o clima de cada dia. Não enviamos seu nome, e-mail, gastos nem o nome da viagem. Trate o que for enviado como público.</p>
        {campo && <p role="alert" className="text-red-800">{campo}</p>}
        <div className="flex flex-wrap gap-2"><button className={destaque} disabled={pendente}>{regenerar?titulo:"Gerar"}</button>
          <button type="button" className={botao} onClick={()=>ref.current?.close()}>Cancelar</button></div>
      </form>
    </dialog>
  </>;
}

function Excluir({id,refDialog,bloqueado}:{id:string;refDialog:React.RefObject<HTMLDialogElement|null>;bloqueado:boolean}){
  const [erro,avisar]=useState("");
  const [pendente,iniciar]=useTransition();
  return <>
    <button className={botao} disabled={bloqueado} onClick={()=>refDialog.current?.showModal()}>Apagar sugestões da IA</button>
    <dialog ref={refDialog} className={caixa} aria-label="Apagar sugestões da IA">
      <p>Apagar todas as sugestões da IA (atividades e itens da mala)? O que você escreveu ou editou continua.</p>
      {erro && <p role="alert">{erro}</p>}
      <div className="flex gap-2">
        <button className={botao+" text-red-800"} disabled={pendente} onClick={()=>iniciar(async()=>{
          try {avisar(await apagarSugestoes(id))}
          catch {avisar("Não foi possível apagar as sugestões.")}
        })}>{pendente?"Apagando…":"Apagar"}</button>
        <button className={botao} disabled={pendente} onClick={()=>refDialog.current?.close()}>Cancelar</button>
      </div>
    </dialog>
  </>;
}
