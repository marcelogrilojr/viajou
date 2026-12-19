"use server";

import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {buscarViagem,ehUuid} from "@/lib/viagens/consultas";
import {formulario} from "./validacao";
import {controle} from "./uso";
import {executar} from "./fluxo";

export async function gerarAction(id:string, anterior:string, form:FormData) {
  const viagem=await buscarViagem(id);
  if (!viagem) return "Viagem não encontrada";
  const db=await createClient();
  const erro=await executar(viagem,form,{
    uso:controle(db,id),
    async salvar(reserva,inicio,dados) {
      const {error}=await db.rpc("substituir_sugestoes_ia",{
        p_viagem:id,p_reserva:reserva,p_inicio:inicio,p_fim:viagem.data_fim,
        p_atividades:dados.atividades,p_mala:dados.mala,
      });
      if (error) throw Error("Falha ao salvar");
    }
  });
  revalidatePath("/viagens/"+id);
  return erro;
}

export async function apagarSugestoes(id:string) {
  if (!await buscarViagem(id)) return "Viagem não encontrada";
  const db=await createClient();
  const {error}=await db.rpc("apagar_sugestoes_ia",{p_viagem:id});
  if (error) return "Não foi possível apagar as sugestões. Tente de novo.";
  revalidatePath("/viagens/"+id);
  return "";
}

export async function alterar(viagem:string,tipo:"atividade"|"mala",id:string|null,
  operacao:"apagar"|"salvar"|"marcar",form:FormData) {
  const v=await buscarViagem(viagem);
  if (!v || (id!==null && !ehUuid(id))) return "Viagem não encontrada";
  const db=await createClient();
  const tabela=tipo==="atividade"?"roteiro_itens":"mala_itens";
  const falha="Não foi possível salvar. Tente de novo.";
  const filtro=()=>db.from(tabela);
  if (operacao==="apagar" && id) {
    const r=await filtro().delete().eq("viagem_id",viagem).eq("id",id).select("id").single();
    if (r.error) return falha;
  } else if (operacao==="marcar" && tipo==="mala" && id) {
    const {error}=await filtro().update({marcado:form.get("marcado")==="sim"})
      .eq("viagem_id",viagem).eq("id",id).select("id").single();
    if (error) return falha;
  } else if (operacao==="salvar") {
    const r=formulario(tipo,v.data_inicio,v.data_fim).safeParse(Object.fromEntries(form));
    if (!r.success) return tipo==="atividade"?"Confira o título, a data e o período da atividade.":"Confira o nome e a categoria.";
    if (!id) {
      const {error}=await filtro().insert({...r.data,viagem_id:viagem,origem:"usuaria"});
      if (error) return falha;
    } else {
      const {data:atual}=await filtro().select("*").eq("viagem_id",viagem).eq("id",id).maybeSingle();
      if (!atual) return "Item não encontrado";
      if (Object.entries(r.data).some(([k,valor])=>(atual[k]??"")!==valor)) {
        const {error}=await filtro().update({...r.data,origem:"usuaria"})
          .eq("viagem_id",viagem).eq("id",id).select("id").single();
        if (error) return falha;
      }
    }
  } else return falha;
  revalidatePath("/viagens/"+viagem);
  return "";
}
