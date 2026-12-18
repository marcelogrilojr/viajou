import "server-only";
import { cacheLife } from "next/cache";
import { ehDataValida } from "@/lib/datas";
import { arredondarTaxa } from "@/lib/dinheiro";
import { buscarJson, ErroApiExterna } from "./http";

// Frankfurter v2 (ADR 0002, item 4; spec 003, seção APIs externas).
// Documentação conferida em 18/12/2026: frankfurter.dev e /v2/openapi.json (versão 2.1.1).
// Para a API só vão códigos de moeda e datas (regra 04, RN-28).
const BASE = "https://api.frankfurter.dev/v2";
const API = "Frankfurter";

/** Reais por 1 unidade da moeda, e a data da cotação que a API usou (RN-10). */
export type Cotacao = { taxa: number; dataCotacao: string };
export type PontoCambio = { data: string; taxa: number };

/** Confere um objeto Rate { date, base, quote, rate } e devolve a cotação para BRL. */
function lerRate(item: unknown): Cotacao | null {
  const r = item as Record<string, unknown> | null;
  if (
    !r ||
    r.quote !== "BRL" ||
    typeof r.rate !== "number" ||
    !(r.rate > 0) ||
    typeof r.date !== "string" ||
    !ehDataValida(r.date)
  ) {
    return null;
  }
  return { taxa: arredondarTaxa(r.rate), dataCotacao: r.date };
}

async function chamarRate(moeda: string, data?: string): Promise<Cotacao> {
  const url = `${BASE}/rate/${encodeURIComponent(moeda)}/BRL${data ? `?date=${data}` : ""}`;
  const cotacao = lerRate(await buscarJson(API, url));
  if (!cotacao) throw new ErroApiExterna(API, "formato");
  return cotacao;
}

export async function chamarCotacaoNaData(moeda: string, data: string) {
  return chamarRate(moeda, data);
}

export async function chamarCotacaoDeHoje(moeda: string) {
  return chamarRate(moeda);
}

export async function chamarSerieCambio(
  moeda: string,
  de: string,
  ate: string
): Promise<PontoCambio[]> {
  const params = new URLSearchParams({ base: moeda, quotes: "BRL", from: de, to: ate });
  const corpo = await buscarJson(API, `${BASE}/rates?${params}`);
  if (!Array.isArray(corpo)) throw new ErroApiExterna(API, "formato");
  const serie = corpo
    .map(lerRate)
    .filter((c): c is Cotacao => c !== null)
    .map((c) => ({ data: c.dataCotacao, taxa: c.taxa }))
    .sort((a, b) => a.data.localeCompare(b.data));
  if (serie.length === 0) throw new ErroApiExterna(API, "formato", "série vazia");
  return serie;
}

/**
 * Cotação de uma data (ao salvar um gasto, RN-09). Fins de semana e feriados voltam com a
 * cotação anterior, até 14 dias (RN-10). Cache de 1 dia para datas passadas; 1 hora quando
 * a data é hoje, porque a cotação do dia ainda pode ser publicada.
 * @param hoje "hoje" de quem chama (entra na chave do cache; não é lido aqui dentro).
 */
export async function buscarCotacaoNaData(
  moeda: string,
  data: string,
  hoje: string
): Promise<Cotacao> {
  "use cache";
  // Uso condicional de cacheLife: só uma chamada roda por execução (docs do Next, cacheLife).
  if (data >= hoje) {
    cacheLife("hours");
  } else {
    cacheLife("days");
  }
  return chamarCotacaoNaData(moeda, data);
}

/** Cotação mais recente (cartão "Cotação de hoje", RN-16). Cache de 1 hora (regra 04). */
export async function buscarCotacaoDeHoje(moeda: string): Promise<Cotacao> {
  "use cache";
  cacheLife("hours");
  return chamarCotacaoDeHoje(moeda);
}

/** Série diária de 1 [moeda] em reais (gráfico de 90 dias e viagem de exemplo). Cache de 1 dia. */
export async function buscarSerieCambio(
  moeda: string,
  de: string,
  ate: string
): Promise<PontoCambio[]> {
  "use cache";
  cacheLife("days");
  return chamarSerieCambio(moeda, de, ate);
}
