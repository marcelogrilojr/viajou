// Único ponto do app que monta o modelo de IA (regra 08 e ADR 0001 v2).
// Provedor, modelo e chave vêm só de variáveis de ambiente. Uso exclusivo no servidor.
import "server-only";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { ChatGoogle } from "@langchain/google/node";
import { ChatGroq } from "@langchain/groq";

// Limites padrão (regra 08). A spec de IA pode ajustar.
export function limiteSaida(dias: number) {
  return Math.min(65536,1024+256*dias);
}
export const TIMEOUT_MS = 60_000; // bem abaixo dos 300 s da Vercel Hobby (regra 09)

export type ProvedorIA = "google" | "groq";

export class ErroConfiguracaoIA extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroConfiguracaoIA";
  }
}

function lerConfig(): { provedor: ProvedorIA; modelo: string; chave: string } {
  const provedor = process.env.IA_PROVEDOR?.trim().toLowerCase();
  const modelo = process.env.IA_MODELO?.trim();
  const chave = process.env.IA_API_KEY?.trim();

  if (provedor !== "google" && provedor !== "groq") {
    throw new ErroConfiguracaoIA(
      'IA_PROVEDOR ausente ou inválido: use "google" ou "groq".',
    );
  }
  if (!modelo) throw new ErroConfiguracaoIA("IA_MODELO não está definido.");
  if (!chave) throw new ErroConfiguracaoIA("IA_API_KEY não está definida.");

  return { provedor, modelo, chave };
}

/** Monta o modelo de chat do provedor configurado. A chave nunca é logada. */
export function criarModelo(limite = limiteSaida(1)): BaseChatModel {
  const { provedor, modelo, chave } = lerConfig();

  if (provedor === "google") {
    return new ChatGoogle(modelo, {
      apiKey: chave,
      maxOutputTokens: limite,
      reasoningEffort: "low",
      maxRetries: 0,
    });
  }

  return new ChatGroq({
    model: modelo,
    apiKey: chave,
    maxTokens: limite,
    maxRetries: 0,
    reasoningEffort: "low",
    timeout: TIMEOUT_MS,
  });
}

/** Opções de cada chamada: corta a espera no timeout (vale para os dois provedores). */
export function identificarModelo() {
  const {provedor,modelo}=lerConfig();
  return {provedor,modelo};
}
