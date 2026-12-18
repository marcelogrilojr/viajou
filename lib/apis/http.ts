import "server-only";

/** Timeout das APIs externas (regra 04). */
export const TIMEOUT_APIS_MS = 8000;

/** Erro de API externa: a tela mostra uma mensagem amigável no lugar do bloco. */
export class ErroApiExterna extends Error {
  readonly api: string;
  readonly motivo: "timeout" | "http" | "rede" | "formato";

  constructor(
    api: string,
    motivo: "timeout" | "http" | "rede" | "formato",
    detalhe?: string
  ) {
    super(`${api}: ${motivo}${detalhe ? ` (${detalhe})` : ""}`);
    this.name = "ErroApiExterna";
    this.api = api;
    this.motivo = motivo;
  }
}

/**
 * GET com timeout de 8 s. Lança ErroApiExterna em qualquer falha: assim a falha
 * nunca é guardada no cache de uma função com "use cache".
 */
export async function buscarJson(api: string, url: string): Promise<unknown> {
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_APIS_MS),
      headers: { Accept: "application/json" },
    });
  } catch (erro) {
    const timeout = erro instanceof DOMException && erro.name === "TimeoutError";
    throw new ErroApiExterna(api, timeout ? "timeout" : "rede");
  }

  if (!resposta.ok) {
    throw new ErroApiExterna(api, "http", String(resposta.status));
  }

  try {
    return await resposta.json();
  } catch {
    throw new ErroApiExterna(api, "formato", "JSON inválido");
  }
}

/** Lista de números ou null do tamanho esperado (dados diários do Open-Meteo). */
export function listaDeNumeros(valor: unknown, tamanho: number): (number | null)[] | null {
  if (!Array.isArray(valor) || valor.length !== tamanho) return null;
  if (!valor.every((item) => item === null || typeof item === "number")) return null;
  return valor as (number | null)[];
}
