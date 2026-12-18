import "server-only";
import { cacheLife } from "next/cache";
import { buscarJson, ErroApiExterna, listaDeNumeros } from "./http";

// Open-Meteo Historical Weather / Archive (ADR 0002; spec 002, API 3).
// Documentação: https://open-meteo.com/en/docs/historical-weather-api
// O histórico não tem chance de chuva: usa a chuva acumulada em mm.
const ENDPOINT = "https://archive-api.open-meteo.com/v1/archive";
const API = "Open-Meteo Archive";

export type DiaHistoricoClima = {
  data: string;
  maxima: number | null;
  minima: number | null;
  /** Chuva acumulada em mm. */
  chuvaMm: number | null;
};

export async function chamarHistorico(
  latitude: number,
  longitude: number,
  fuso: string,
  inicio: string,
  fim: string
): Promise<DiaHistoricoClima[]> {
  const parametros = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    start_date: inicio,
    end_date: fim,
    daily: "temperature_2m_max,temperature_2m_min,precipitation_sum",
    timezone: fuso,
  });
  const corpo = (await buscarJson(API, `${ENDPOINT}?${parametros}`)) as {
    daily?: Record<string, unknown>;
  };

  const diario = corpo?.daily;
  const datas = diario?.time;
  if (!Array.isArray(datas) || !datas.every((d) => typeof d === "string")) {
    throw new ErroApiExterna(API, "formato");
  }
  const maximas = listaDeNumeros(diario?.temperature_2m_max, datas.length);
  const minimas = listaDeNumeros(diario?.temperature_2m_min, datas.length);
  const chuva = listaDeNumeros(diario?.precipitation_sum, datas.length);
  if (!maximas || !minimas || !chuva) {
    throw new ErroApiExterna(API, "formato");
  }

  return datas.map((data: string, i) => ({
    data,
    maxima: maximas[i],
    minima: minimas[i],
    chuvaMm: chuva[i],
  }));
}

/** Clima histórico com cache de 1 dia (séries históricas, regra 04). */
export async function buscarHistorico(
  latitude: number,
  longitude: number,
  fuso: string,
  inicio: string,
  fim: string
): Promise<DiaHistoricoClima[]> {
  "use cache";
  cacheLife("days");
  return chamarHistorico(latitude, longitude, fuso, inicio, fim);
}
