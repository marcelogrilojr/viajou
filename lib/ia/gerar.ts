import "server-only";
import {isAIMessage} from "@langchain/core/messages";
import {criarModelo, limiteSaida, TIMEOUT_MS} from "./modelo";
import {esquema, type Sugestoes} from "./esquema";
import {sistema} from "./prompt";
import {mensagens, traduzir} from "./erros";
import {normalizar} from "@/lib/roteiro/validacao";

export type Uso = {tentativa:number; resultado:string; tokens_entrada:number|null; tokens_saida:number|null};
type Resposta = {parsed:unknown; raw:{usage_metadata?:{input_tokens:number;output_tokens:number}}};
type Invocar = (signal:AbortSignal)=>Promise<Resposta>;

export function preparar(mensagem:string, dias:number): Invocar {
  const modelo=criarModelo(limiteSaida(dias)).withStructuredOutput(esquema,{includeRaw:true});
  return async signal=>{
    const {raw,parsed}=await modelo.invoke([["system",sistema],["human",mensagem]],{signal});
    return {parsed,raw:{usage_metadata:isAIMessage(raw)?raw.usage_metadata:undefined}};
  };
}

export async function gerar(dias:string[], invocar:Invocar, registrar:(uso:Uso)=>Promise<void>,
  signal=AbortSignal.timeout(TIMEOUT_MS)):Promise<{dados:Sugestoes}|{erro:string}> {
  for (const tentativa of [1,2]) {
    if (signal.aborted) return {erro:mensagens.demora};
    let resposta:Resposta;
    try {
      resposta=await invocar(signal);
    } catch (e) {
      const falha=traduzir(e,signal.aborted);
      await registrar({tentativa,resultado:falha.resultado,tokens_entrada:null,tokens_saida:null});
      return {erro:falha.erro};
    }
    const tokens=resposta.raw.usage_metadata;
    const dados=normalizar(resposta.parsed,dias);
    await registrar({tentativa,resultado:dados?"sucesso":"formato",
      tokens_entrada:tokens?.input_tokens??null,tokens_saida:tokens?.output_tokens??null});
    if (dados) return {dados};
  }
  return {erro:mensagens.formato};
}
