import type { Moeda } from "@/lib/moedas";

/** Uma viagem como vem do banco (tabela public.viagens). */
export type Viagem = {
  interesses: string[] | null;
  estilo: string | null;
  id: string;
  nome: string;
  destino_cidade: string;
  destino_regiao: string | null;
  destino_pais: string;
  destino_codigo_pais: string;
  latitude: number;
  longitude: number;
  fuso_horario: string;
  moeda_destino: Moeda;
  data_inicio: string;
  data_fim: string;
  orcamento_total_brl: number;
  /** Viagem de exemplo criada pelo app (spec 003, RN-22). */
  exemplo: boolean;
};

export const COLUNAS_VIAGEM =
  "id, nome, destino_cidade, destino_regiao, destino_pais, destino_codigo_pais, latitude, longitude, fuso_horario, moeda_destino, data_inicio, data_fim, orcamento_total_brl, exemplo, interesses, estilo";

/** Valores do formulário de viagem, como texto (para devolver ao formulário em caso de erro). */
export type ValoresFormularioViagem = {
  nome: string;
  destinoCidade: string;
  destinoRegiao: string;
  destinoPais: string;
  destinoCodigoPais: string;
  latitude: string;
  longitude: string;
  fusoHorario: string;
  moeda: string;
  dataInicio: string;
  dataFim: string;
  orcamentoTotal: string;
};

/** Cidade devolvida por /api/cidades (spec 002, API 1 + RN-06). */
export type CidadeEncontrada = {
  nome: string;
  regiao: string | null;
  pais: string;
  codigoPais: string;
  latitude: number;
  longitude: number;
  fuso: string;
  moedaSugerida: Moeda | null;
};

export type EstadoFormularioViagem = {
  erro?: string;
  valores?: ValoresFormularioViagem;
};
