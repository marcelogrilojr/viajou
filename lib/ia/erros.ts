export const mensagens = {
  limite: "O limite de uso da IA foi atingido por agora. Tente de novo daqui a alguns minutos.",
  configuracao: "A IA está indisponível por um problema de configuração do app. Tente mais tarde.",
  demora: "A IA demorou demais para responder. Nada foi alterado. Tente de novo.",
  formato: "A IA devolveu uma resposta que não conseguimos usar. Nada foi alterado. Tente de novo.",
  clima: "Não foi possível carregar o clima agora, e ele é necessário para montar o roteiro. Tente de novo em instantes.",
  salvar: "Não foi possível salvar as sugestões. Nada foi alterado. Tente de novo.",
  ocupada: "Já estamos gerando o roteiro desta viagem.",
  terminada: "Esta viagem já terminou.",
};

export function traduzir(erro:unknown, expirou=false) {
  const e=erro as {status?:number;name?:string;headers?:Headers & Record<string,string>};
  if (expirou || /Timeout|Abort/.test(e?.name??""))
    return {resultado:"demora",erro:mensagens.demora};
  if (e?.status===429) {
    const valor=e.headers?.get?.("retry-after") ?? e.headers?.["retry-after"];
    const segundos=Number.isFinite(Number(valor)) ? Number(valor) : (Date.parse(valor??"")-Date.now())/1000;
    const n=Math.max(1,Math.ceil(segundos/60));
    return {resultado:"limite",erro:Number.isFinite(n)
      ? mensagens.limite.replace("alguns minutos",`cerca de ${n} minuto${n===1?"":"s"}`)
      : mensagens.limite};
  }
  if (e?.status===401 || e?.status===404) {
    console.error("Falha de configuração da IA",e.status);
    return {resultado:e.status===401?"chave_invalida":"modelo_inexistente",erro:mensagens.configuracao};
  }
  return {resultado:"outro_erro",erro:"A IA está indisponível agora. Tente de novo em instantes."};
}
