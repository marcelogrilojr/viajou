// Validação dos formulários de gasto e de orçamento no servidor (spec 003, RN-02, RN-05 a RN-07, RN-11, RN-12).
import { ehDataValida, hojeNoFuso } from "@/lib/datas";
import {
  converterParaReais,
  lerCotacao,
  lerReais,
  lerValor,
  VALOR_MAXIMO_REAIS,
} from "@/lib/dinheiro";
import { ehMoeda, type Moeda } from "@/lib/moedas";
import { CATEGORIAS, ehCategoria, NOMES_CATEGORIAS, type Categoria } from "./categorias";
import type {
  CampoGasto,
  ValoresFormularioGasto,
  ValoresFormularioOrcamento,
} from "./tipos";

export const TAMANHO_MAXIMO_DESCRICAO = 80;

/**
 * Moedas aceitas num gasto (RN-06, RN-06A): BRL e a moeda da viagem; na edição,
 * também a moeda que o gasto já tinha, mesmo que a viagem tenha trocado de moeda.
 */
export function moedasPermitidas(moedaViagem: Moeda, moedaAtualDoGasto?: Moeda): Moeda[] {
  const lista: Moeda[] = ["BRL"];
  for (const moeda of [moedaViagem, moedaAtualDoGasto]) {
    if (moeda && !lista.includes(moeda)) lista.push(moeda);
  }
  return lista;
}

export function lerValoresGasto(formData: FormData): ValoresFormularioGasto {
  const texto = (campo: string) => String(formData.get(campo) ?? "").trim();
  return {
    dataGasto: texto("dataGasto"),
    categoria: texto("categoria"),
    descricao: texto("descricao"),
    valor: texto("valor"),
    moeda: texto("moeda").toUpperCase(),
    cotacaoManual: texto("cotacaoManual"),
  };
}

/** Campos do gasto já validados. A cotação e o valor em reais vêm depois (RN-08 a RN-11). */
export type DadosGasto = {
  data_gasto: string;
  categoria: Categoria;
  descricao: string;
  moeda_original: Moeda;
  valor_original: number;
};

export type ResultadoValidacaoGasto =
  | { ok: true; dados: DadosGasto }
  | { ok: false; erro: string; campo: CampoGasto };

export function validarGasto(
  v: ValoresFormularioGasto,
  opcoes: {
    moedaViagem: Moeda;
    fusoViagem: string;
    moedaAtualDoGasto?: Moeda;
    agora?: Date;
  }
): ResultadoValidacaoGasto {
  if (!ehDataValida(v.dataGasto)) {
    return { ok: false, campo: "dataGasto", erro: "Informe a data do gasto." };
  }
  // RN-07: qualquer data até hoje, no fuso do destino (pergunta 1: a).
  if (v.dataGasto > hojeNoFuso(opcoes.fusoViagem, opcoes.agora)) {
    return { ok: false, campo: "dataGasto", erro: "A data do gasto não pode ser depois de hoje." };
  }

  if (!ehCategoria(v.categoria)) {
    return { ok: false, campo: "categoria", erro: "Escolha a categoria." };
  }

  if (!v.descricao) return { ok: false, campo: "descricao", erro: "Informe a descrição." };
  if (v.descricao.length > TAMANHO_MAXIMO_DESCRICAO) {
    return {
      ok: false,
      campo: "descricao",
      erro: `A descrição pode ter até ${TAMANHO_MAXIMO_DESCRICAO} caracteres.`,
    };
  }

  const valor = lerValor(v.valor);
  if (valor === null || valor <= 0 || valor > VALOR_MAXIMO_REAIS) {
    return {
      ok: false,
      campo: "valor",
      erro: "Informe um valor maior que zero (ex.: 25.000,00).",
    };
  }

  // RN-06: viagem em BRL não mostra o campo de moeda; vazio vale BRL só nesse caso.
  const permitidas = moedasPermitidas(opcoes.moedaViagem, opcoes.moedaAtualDoGasto);
  const moeda = v.moeda === "" && permitidas.length === 1 ? "BRL" : v.moeda;
  if (!ehMoeda(moeda) || !permitidas.includes(moeda)) {
    return { ok: false, campo: "moeda", erro: "Escolha a moeda do gasto." };
  }

  return {
    ok: true,
    dados: {
      data_gasto: v.dataGasto,
      categoria: v.categoria,
      descricao: v.descricao,
      moeda_original: moeda,
      valor_original: valor,
    },
  };
}

/** Cotação manual (RN-11): lê o campo e confere o valor em reais (RN-12). */
export function validarCotacaoManual(
  texto: string
): { ok: true; taxa: number } | { ok: false; erro: string } {
  const taxa = lerCotacao(texto);
  if (taxa === null) {
    return { ok: false, erro: "Informe a cotação em reais por 1 unidade (ex.: 0,0046)." };
  }
  return { ok: true, taxa };
}

/** RN-12: o valor em reais precisa dar pelo menos R$ 0,01. */
export function valorEmReaisValido(valorOriginal: number, taxa: number) {
  const valorBrl = converterParaReais(valorOriginal, taxa);
  return valorBrl >= 0.01 && valorBrl <= VALOR_MAXIMO_REAIS ? valorBrl : null;
}

export const ERRO_MENOS_DE_UM_CENTAVO =
  "Este valor dá menos de R$ 0,01. Confira o valor digitado.";

// ---------------- Orçamento por categoria (RN-02, RN-04) ----------------

export function lerValoresOrcamento(formData: FormData): ValoresFormularioOrcamento {
  return Object.fromEntries(
    CATEGORIAS.map((categoria) => [categoria, String(formData.get(categoria) ?? "").trim()])
  ) as ValoresFormularioOrcamento;
}

/** Valor por categoria; null = campo vazio (sem planejado, conta como R$ 0,00: RN-04). */
export type DadosOrcamento = Record<Categoria, number | null>;

export function validarOrcamento(
  v: ValoresFormularioOrcamento
): { ok: true; dados: DadosOrcamento } | { ok: false; erro: string; campo: Categoria } {
  const dados = {} as DadosOrcamento;
  for (const categoria of CATEGORIAS) {
    const texto = v[categoria];
    if (texto === "") {
      dados[categoria] = null;
      continue;
    }
    const valor = lerReais(texto);
    if (valor === null || valor > VALOR_MAXIMO_REAIS) {
      return {
        ok: false,
        campo: categoria,
        erro: `${NOMES_CATEGORIAS[categoria]}: informe um valor em reais (ex.: 1.500,00).`,
      };
    }
    dados[categoria] = valor;
  }
  return { ok: true, dados };
}
