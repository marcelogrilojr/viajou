import "server-only";
import { cacheLife } from "next/cache";
import type { Feriado } from "@/lib/feriados/regra";
import { buscarJson, ErroApiExterna } from "./http";

// BrasilAPI · Feriados nacionais (ADR 0002; spec 002, API 4).
// Endpoint e campos conferidos em chamada real (18/12/2026): date, name, type.
const ENDPOINT = "https://brasilapi.com.br/api/feriados/v1";
const API = "BrasilAPI Feriados";

export async function chamarFeriados(ano: number): Promise<Feriado[]> {
  const corpo = await buscarJson(API, `${ENDPOINT}/${ano}`);
  if (!Array.isArray(corpo)) {
    throw new ErroApiExterna(API, "formato");
  }
  return corpo.flatMap((item): Feriado[] => {
    const r = item as Record<string, unknown>;
    return typeof r.date === "string" && typeof r.name === "string"
      ? [{ data: r.date, nome: r.name }]
      : [];
  });
}

/** Feriados nacionais de um ano, com cache de 1 dia (regra 04). */
export async function buscarFeriados(ano: number): Promise<Feriado[]> {
  "use cache";
  cacheLife("days");
  return chamarFeriados(ano);
}
