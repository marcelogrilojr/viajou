// Validação do formulário de viagem no servidor (spec 002, RN-01 a RN-06 e RN-24).
import { ehDataValida, ehFusoValido, hojeNoFuso } from "@/lib/datas";
import { lerReais, VALOR_MAXIMO_REAIS } from "@/lib/dinheiro";
import { ehMoeda, type Moeda } from "@/lib/moedas";
import type { ValoresFormularioViagem } from "./tipos";

export const TAMANHO_MAXIMO_NOME = 80;

/** Linha pronta para gravar em public.viagens. Não tem user_id: ele vem do banco (RN-07). */
export type DadosViagem = {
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
};

export type ResultadoValidacao =
  | { ok: true; dados: DadosViagem }
  | { ok: false; erro: string };

export function lerValoresFormulario(formData: FormData): ValoresFormularioViagem {
  const texto = (campo: string) => String(formData.get(campo) ?? "").trim();
  return {
    nome: texto("nome"),
    destinoCidade: texto("destinoCidade"),
    destinoRegiao: texto("destinoRegiao"),
    destinoPais: texto("destinoPais"),
    destinoCodigoPais: texto("destinoCodigoPais").toUpperCase(),
    latitude: texto("latitude"),
    longitude: texto("longitude"),
    fusoHorario: texto("fusoHorario"),
    moeda: texto("moeda"),
    dataInicio: texto("dataInicio"),
    dataFim: texto("dataFim"),
    orcamentoTotal: texto("orcamentoTotal"),
  };
}

function numeroNaFaixa(texto: string, minimo: number, maximo: number) {
  if (texto === "") return null;
  const valor = Number(texto);
  return Number.isFinite(valor) && valor >= minimo && valor <= maximo ? valor : null;
}

/**
 * @param dataInicioOriginal na edição, a data de início salva: se não mudar, a viagem pode já ter começado (RN-04).
 */
export function validarViagem(
  v: ValoresFormularioViagem,
  opcoes: { dataInicioOriginal?: string; agora?: Date } = {}
): ResultadoValidacao {
  if (!v.nome) return { ok: false, erro: "Informe o nome da viagem." };
  if (v.nome.length > TAMANHO_MAXIMO_NOME) {
    return { ok: false, erro: `O nome da viagem pode ter até ${TAMANHO_MAXIMO_NOME} caracteres.` };
  }

  // RN-03: o destino só vale se veio de um resultado da busca (o servidor confere os campos de novo).
  const latitude = numeroNaFaixa(v.latitude, -90, 90);
  const longitude = numeroNaFaixa(v.longitude, -180, 180);
  if (
    !v.destinoCidade ||
    !v.destinoPais ||
    !/^[A-Z]{2}$/.test(v.destinoCodigoPais) ||
    latitude === null ||
    longitude === null ||
    !v.fusoHorario ||
    !ehFusoValido(v.fusoHorario)
  ) {
    return { ok: false, erro: "Escolha o destino na lista de cidades." };
  }

  if (!ehMoeda(v.moeda)) return { ok: false, erro: "Escolha a moeda do destino." };

  if (!ehDataValida(v.dataInicio)) return { ok: false, erro: "Informe a data de início." };
  if (!ehDataValida(v.dataFim)) return { ok: false, erro: "Informe a data de fim." };
  if (v.dataFim < v.dataInicio) {
    return { ok: false, erro: "A data de fim não pode ser antes da data de início." };
  }

  // RN-04: na criação, e na edição só se a data de início mudar.
  const hoje = hojeNoFuso(v.fusoHorario, opcoes.agora);
  const dataInicioMudou = v.dataInicio !== opcoes.dataInicioOriginal;
  if (dataInicioMudou && v.dataInicio < hoje) {
    return { ok: false, erro: "A data de início não pode ser antes de hoje." };
  }

  const orcamento = lerReais(v.orcamentoTotal);
  if (orcamento === null || orcamento > VALOR_MAXIMO_REAIS) {
    return { ok: false, erro: "Informe o orçamento total em reais (ex.: 7.500,00)." };
  }

  return {
    ok: true,
    dados: {
      nome: v.nome,
      destino_cidade: v.destinoCidade,
      destino_regiao: v.destinoRegiao || null,
      destino_pais: v.destinoPais,
      destino_codigo_pais: v.destinoCodigoPais,
      latitude,
      longitude,
      fuso_horario: v.fusoHorario,
      moeda_destino: v.moeda,
      data_inicio: v.dataInicio,
      data_fim: v.dataFim,
      orcamento_total_brl: orcamento,
    },
  };
}
