import "server-only";
import type {Viagem} from "@/lib/viagens/tipos";
import type {Sugestoes} from "@/lib/ia/esquema";
import {mensagens} from "@/lib/ia/erros";
import {mensagem} from "@/lib/ia/prompt";
import {gerar, preparar} from "@/lib/ia/gerar";
import {diasGerados} from "./dias";
import {preferencias} from "./validacao";
import {climaDosDias} from "./clima-do-dia";
import type {controle} from "./uso";

type Servicos = {
  uso:ReturnType<typeof controle>;
  salvar:(reserva:string,inicio:string,dados:Sugestoes)=>Promise<void>;
  clima?:typeof climaDosDias;
  modelo?:typeof preparar;
};

export async function executar(v:Viagem|null, form:FormData,
  {uso,salvar,clima=climaDosDias,modelo=preparar}:Servicos) {
  if (!v) return "Viagem não encontrada";
  const {dias,hoje}=diasGerados(v);
  if (!dias.length) return mensagens.terminada;
  const prefs=preferencias.safeParse({interesses:form.getAll("interesses"),estilo:form.get("estilo")});
  if (!prefs.success) return "Escolha de 1 a 5 interesses e um estilo.";
  const {interesses,estilo}=prefs.data;
  const {data:reserva,error}=await uso.reservar(interesses,estilo);
  if (error) return mensagens.salvar;
  if (!reserva) return mensagens.ocupada;
  try {
    const tempo=await clima(v,dias,hoje).catch(()=>null);
    if (!tempo || tempo.length!==dias.length) return mensagens.clima;
    const invocar=modelo(mensagem(v,tempo,interesses,estilo),dias.length);
    const resultado=await gerar(dias,invocar,uso.registrar);
    if ("erro" in resultado) return resultado.erro;
    await salvar(reserva,dias[0],resultado.dados);
    return "";
  } catch(e) {
    return e instanceof Error && e.name==="ErroConfiguracaoIA" ? mensagens.configuracao : mensagens.salvar;
  } finally {
    await uso.liberar(reserva);
  }
}
