// Modelo fixo da viagem de exemplo (spec 003, RN-22; pergunta 4: a). Dados fictícios.
// Buenos Aires em andamento: de hoje − 3 a hoje + 3 dias, no fuso do destino.
import { somarDias } from "@/lib/datas";
import { converterParaReais } from "@/lib/dinheiro";
import type { Categoria } from "@/lib/gastos/categorias";
import { cotacaoAteAData, DIAS_MAXIMOS_SEM_COTACAO } from "@/lib/gastos/cotacao";

export const FUSO_EXEMPLO = "America/Argentina/Buenos_Aires";
export const MOEDA_EXEMPLO = "ARS" as const;

const VIAGEM = {
  nome: "Viagem de exemplo: Buenos Aires",
  destino_cidade: "Buenos Aires",
  destino_regiao: "Buenos Aires F.D.",
  destino_pais: "Argentina",
  destino_codigo_pais: "AR",
  latitude: -34.61315,
  longitude: -58.37723,
  fuso_horario: FUSO_EXEMPLO,
  moeda_destino: MOEDA_EXEMPLO,
  orcamento_total_brl: 6000,
  exemplo: true,
};

/** Soma R$ 5.500,00 (dentro do total de R$ 6.000,00). Comida fica abaixo do que será gasto. */
const PLANEJADOS: { categoria: Categoria; valor_planejado_brl: number }[] = [
  { categoria: "hospedagem", valor_planejado_brl: 2000 },
  { categoria: "transporte", valor_planejado_brl: 1500 },
  { categoria: "comida", valor_planejado_brl: 700 },
  { categoria: "passeios", valor_planejado_brl: 800 },
  { categoria: "compras", valor_planejado_brl: 500 },
];

type ModeloGasto = {
  /** Dias em relação a hoje (0 = hoje; nunca positivo: RN-07). */
  dia: number;
  categoria: Categoria;
  descricao: string;
  moeda: "BRL" | typeof MOEDA_EXEMPLO;
  valor: number;
};

/** 10 gastos: 2 pagos antes da viagem (em reais) e 8 nos dias já passados da viagem. */
const GASTOS: ModeloGasto[] = [
  { dia: -40, categoria: "hospedagem", descricao: "Hostel em Palermo (6 noites)", moeda: "BRL", valor: 1850 },
  { dia: -35, categoria: "transporte", descricao: "Passagem de ônibus ida e volta", moeda: "BRL", valor: 1320 },
  { dia: -3, categoria: "transporte", descricao: "Táxi da rodoviária", moeda: "ARS", valor: 18000 },
  { dia: -3, categoria: "comida", descricao: "Jantar de chegada", moeda: "ARS", valor: 85000 },
  { dia: -2, categoria: "passeios", descricao: "Tour pelo Caminito", moeda: "ARS", valor: 45000 },
  { dia: -2, categoria: "comida", descricao: "Almoço em San Telmo", moeda: "ARS", valor: 60000 },
  { dia: -1, categoria: "comida", descricao: "Mercado (cartão)", moeda: "BRL", valor: 180 },
  { dia: -1, categoria: "passeios", descricao: "Ingresso de museu", moeda: "ARS", valor: 30000 },
  { dia: 0, categoria: "compras", descricao: "Feira de San Telmo", moeda: "ARS", valor: 70000 },
  { dia: 0, categoria: "comida", descricao: "Pizzaria", moeda: "ARS", valor: 55000 },
];

/** Período que a série de câmbio precisa cobrir: do 1º gasto em ARS − 14 dias até hoje. */
export function periodoDaSerie(hoje: string) {
  const primeiroDia = Math.min(...GASTOS.filter((g) => g.moeda !== "BRL").map((g) => g.dia));
  return { de: somarDias(hoje, primeiroDia - DIAS_MAXIMOS_SEM_COTACAO), ate: hoje };
}

/**
 * Monta as linhas a gravar. Cada gasto em ARS usa a cotação mais recente da série até a
 * data dele (o mesmo critério da RN-10). Devolve null se faltar cotação para algum gasto.
 */
export function montarViagemExemplo(hoje: string, serie: { data: string; taxa: number }[]) {
  const gastos = [];
  for (const g of GASTOS) {
    const data = somarDias(hoje, g.dia);
    let cambio = { taxa_cambio_para_brl: 1, data_cotacao: null as string | null };
    if (g.moeda !== "BRL") {
      const cotacao = cotacaoAteAData(serie, data, somarDias(data, -DIAS_MAXIMOS_SEM_COTACAO));
      if (!cotacao) return null;
      cambio = { taxa_cambio_para_brl: cotacao.taxa, data_cotacao: cotacao.dataCotacao };
    }
    gastos.push({
      data_gasto: data,
      categoria: g.categoria,
      descricao: g.descricao,
      moeda_original: g.moeda,
      valor_original: g.valor,
      ...cambio,
      valor_brl: converterParaReais(g.valor, cambio.taxa_cambio_para_brl),
      cotacao_manual: false,
    });
  }

  return {
    viagem: { ...VIAGEM, data_inicio: somarDias(hoje, -3), data_fim: somarDias(hoje, 3) },
    planejados: PLANEJADOS,
    gastos,
  };
}
