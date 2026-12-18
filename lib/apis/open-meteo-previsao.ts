import "server-only";
import { cacheLife } from "next/cache";
import { buscarJson, ErroApiExterna, listaDeNumeros } from "./http";

// Open-Meteo Forecast (ADR 0002; spec 002, API 2).
// Documentação: https://open-meteo.com/en/docs
const ENDPOINT = "https://api.open-meteo.com/v1/forecast";
const API = "Open-Meteo Forecast";

export type DiaPrevisao = {
  data: string;
  maxima: number | null;
  minima: number | null;
  /** Chance de chuva em %. */
  chanceChuva: number | null;
};

export async function chamarPrevisao(
  latitude: number,
  longitude: number,
  fuso: string,
  inicio: string,
  fim: string
): Promise<DiaPrevisao[]> {
  const parametros = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: fuso,
    start_date: inicio,
    end_date: fim,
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
  const chuva = listaDeNumeros(diario?.precipitation_probability_max, datas.length);
  if (!maximas || !minimas || !chuva) {
    throw new ErroApiExterna(API, "formato");
  }

  return datas.map((data: string, i) => ({
    data,
    maxima: maximas[i],
    minima: minimas[i],
    chanceChuva: chuva[i],
  }));
}

/** Previsão diária com cache de 1 hora (regra 04). */
export async function buscarPrevisao(
  latitude: number,
  longitude: number,
  fuso: string,
  inicio: string,
  fim: string
): Promise<DiaPrevisao[]> {
  "use cache";
  cacheLife("hours");
  return chamarPrevisao(latitude, longitude, fuso, inicio, fim);
}
