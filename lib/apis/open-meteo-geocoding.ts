import "server-only";
import { cacheLife } from "next/cache";
import { buscarJson, ErroApiExterna } from "./http";

// Open-Meteo Geocoding (ADR 0002; spec 002, API 1).
// Documentação: https://open-meteo.com/en/docs/geocoding-api
const ENDPOINT = "https://geocoding-api.open-meteo.com/v1/search";
const API = "Open-Meteo Geocoding";

export type Cidade = {
  nome: string;
  regiao: string | null;
  pais: string;
  codigoPais: string;
  latitude: number;
  longitude: number;
  fuso: string;
};

/** Busca sem cache (usada pela versão com cache e pelos testes). */
export async function chamarGeocoding(nome: string): Promise<Cidade[]> {
  const parametros = new URLSearchParams({
    name: nome,
    count: "5",
    language: "pt",
    format: "json",
  });
  const corpo = await buscarJson(API, `${ENDPOINT}?${parametros}`);

  if (typeof corpo !== "object" || corpo === null) {
    throw new ErroApiExterna(API, "formato");
  }
  // Sem resultados, a resposta vem sem a chave "results" (conferido em 18/12/2026).
  const resultados = (corpo as { results?: unknown }).results;
  if (resultados === undefined) return [];
  if (!Array.isArray(resultados)) throw new ErroApiExterna(API, "formato");

  return resultados.flatMap((item): Cidade[] => {
    const r = item as Record<string, unknown>;
    if (
      typeof r.name !== "string" ||
      typeof r.country_code !== "string" ||
      typeof r.latitude !== "number" ||
      typeof r.longitude !== "number" ||
      typeof r.timezone !== "string"
    ) {
      return []; // Resultado incompleto não serve para criar viagem.
    }
    return [
      {
        nome: r.name,
        regiao: typeof r.admin1 === "string" ? r.admin1 : null,
        pais: typeof r.country === "string" ? r.country : r.country_code,
        codigoPais: r.country_code.toUpperCase(),
        latitude: r.latitude,
        longitude: r.longitude,
        fuso: r.timezone,
      },
    ];
  });
}

/** Busca de cidades com cache de 1 dia por texto buscado (regra 04). */
export async function buscarCidades(nome: string): Promise<Cidade[]> {
  "use cache";
  cacheLife("days");
  return chamarGeocoding(nome);
}
