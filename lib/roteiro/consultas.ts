import "server-only";
import {createClient} from "@/lib/supabase/server";
import {ehUuid} from "@/lib/viagens/consultas";
import type {Sugestoes} from "@/lib/ia/esquema";

type Base = {id:string; origem:"ia"|"usuaria"};
export type Atividade = Base & Omit<Sugestoes["atividades"][number],"descricao"> & {descricao:string|null};
export type Item = Base & Sugestoes["mala"][number] & {marcado:boolean};

export async function listarItens(viagem:string) {
  const db=await createClient();
  const {data:{user}}=await db.auth.getUser();
  if (!user || !ehUuid(viagem)) throw Error("Viagem não encontrada");
  const consulta=(tabela:string,colunas:string)=>db.from(tabela).select(colunas)
    .eq("viagem_id",viagem).eq("user_id",user.id).order("criado_em").order("id");
  const [a,m]=await Promise.all([
    consulta("roteiro_itens","id,origem,data,periodo,titulo,descricao").overrideTypes<Atividade[],{merge:false}>(),
    consulta("mala_itens","id,origem,nome,categoria,marcado").overrideTypes<Item[],{merge:false}>()
  ]);
  if (a.error || m.error) throw Error("Falha na leitura");
  return {atividades:a.data,mala:m.data};
}
