import type { Moeda } from "@/lib/moedas";
import type { Categoria } from "./categorias";

/** Um gasto como vem do banco (tabela public.gastos). */
export type Gasto = {
  id: string;
  viagem_id: string;
  categoria: Categoria;
  descricao: string;
  data_gasto: string;
  moeda_original: Moeda;
  valor_original: number;
  taxa_cambio_para_brl: number;
  valor_brl: number;
  cotacao_manual: boolean;
  data_cotacao: string | null;
};

export const COLUNAS_GASTO =
  "id, viagem_id, categoria, descricao, data_gasto, moeda_original, valor_original, taxa_cambio_para_brl, valor_brl, cotacao_manual, data_cotacao";

/** Um valor planejado por categoria (tabela public.orcamentos_categoria). */
export type OrcamentoCategoria = {
  categoria: Categoria;
  valor_planejado_brl: number;
};

/** Valores do formulário de gasto, como texto (para devolver ao formulário em caso de erro). */
export type ValoresFormularioGasto = {
  dataGasto: string;
  categoria: string;
  descricao: string;
  valor: string;
  moeda: string;
  /** Só na cotação manual (RN-11). */
  cotacaoManual: string;
};

export type CampoGasto = keyof ValoresFormularioGasto;

export type EstadoFormularioGasto = {
  erro?: string;
  campo?: CampoGasto;
  valores?: ValoresFormularioGasto;
  /** A Frankfurter falhou: o formulário mostra o campo de cotação manual (RN-11). */
  precisaCotacaoManual?: boolean;
};

/** Valores do formulário de orçamento por categoria: um texto por categoria. */
export type ValoresFormularioOrcamento = Record<Categoria, string>;

export type EstadoFormularioOrcamento = {
  erro?: string;
  campo?: Categoria;
  valores?: ValoresFormularioOrcamento;
};
