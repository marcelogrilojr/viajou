"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { hojeNoFuso } from "@/lib/datas";
import { MOEDAS, NOMES_MOEDAS } from "@/lib/moedas";
import type {
  CidadeEncontrada,
  EstadoFormularioViagem,
  ValoresFormularioViagem,
} from "@/lib/viagens/tipos";
import { BuscaCidade } from "./busca-cidade";

const VAZIO: ValoresFormularioViagem = {
  nome: "",
  destinoCidade: "",
  destinoRegiao: "",
  destinoPais: "",
  destinoCodigoPais: "",
  latitude: "",
  longitude: "",
  fusoHorario: "",
  moeda: "",
  dataInicio: "",
  dataFim: "",
  orcamentoTotal: "",
};

const CLASSE_CAMPO =
  "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-100 disabled:text-slate-500";
const CLASSE_ROTULO = "mb-1.5 block text-sm font-medium text-slate-800";

/**
 * Formulário de criar e editar viagem (RN-01 a RN-06, RN-24).
 * Todos os campos são controlados, para nada se perder quando o servidor devolve um erro.
 */
export function FormularioViagem({
  acao,
  modo,
  valoresIniciais = VAZIO,
  hrefCancelar,
}: {
  acao: (
    estado: EstadoFormularioViagem,
    formData: FormData
  ) => Promise<EstadoFormularioViagem>;
  modo: "criar" | "editar";
  valoresIniciais?: ValoresFormularioViagem;
  hrefCancelar: string;
}) {
  const [estado, formAction, enviando] = useActionState(acao, {});
  const [v, setV] = useState<ValoresFormularioViagem>(valoresIniciais);
  const [semSugestao, setSemSugestao] = useState(false);

  const temDestino = v.destinoCidade !== "" && v.fusoHorario !== "";

  // Data mínima do calendário: calculada ao escolher a cidade (um evento no navegador), para não
  // ler a hora na renderização do servidor (cacheComponents). O servidor valida de qualquer forma (RN-04).
  const [hoje, setHoje] = useState<string | undefined>(undefined);

  function mudar(campo: keyof ValoresFormularioViagem, valor: string) {
    setV((atual) => ({ ...atual, [campo]: valor }));
  }

  function escolherCidade(cidade: CidadeEncontrada | null) {
    setHoje(cidade ? hojeNoFuso(cidade.fuso) : undefined);
    if (!cidade) {
      setSemSugestao(false);
      setV((atual) => ({
        ...atual,
        destinoCidade: "",
        destinoRegiao: "",
        destinoPais: "",
        destinoCodigoPais: "",
        latitude: "",
        longitude: "",
        fusoHorario: "",
      }));
      return;
    }
    // RN-06: a moeda sugerida é recalculada a cada destino; a usuária pode trocar.
    setSemSugestao(cidade.moedaSugerida === null);
    setV((atual) => ({
      ...atual,
      destinoCidade: cidade.nome,
      destinoRegiao: cidade.regiao ?? "",
      destinoPais: cidade.pais,
      destinoCodigoPais: cidade.codigoPais,
      latitude: String(cidade.latitude),
      longitude: String(cidade.longitude),
      fusoHorario: cidade.fuso,
      moeda: cidade.moedaSugerida ?? "",
    }));
  }

  const destinoInicial = valoresIniciais.destinoCidade
    ? {
        nome: valoresIniciais.destinoCidade,
        regiao: valoresIniciais.destinoRegiao || null,
        pais: valoresIniciais.destinoPais,
      }
    : null;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {estado.erro ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {estado.erro}
        </div>
      ) : null}

      <div>
        <label htmlFor="viagem-nome" className={CLASSE_ROTULO}>
          Nome da viagem
        </label>
        <input
          id="viagem-nome"
          name="nome"
          type="text"
          maxLength={80}
          value={v.nome}
          onChange={(e) => mudar("nome", e.target.value)}
          placeholder="ex.: Buenos Aires com as meninas"
          className={CLASSE_CAMPO}
        />
      </div>

      <BuscaCidade escolhida={destinoInicial} aoEscolher={escolherCidade} />
      {/* Dados do destino escolhido; o servidor confere tudo de novo (RN-03). */}
      <input type="hidden" name="destinoCidade" value={v.destinoCidade} />
      <input type="hidden" name="destinoRegiao" value={v.destinoRegiao} />
      <input type="hidden" name="destinoPais" value={v.destinoPais} />
      <input type="hidden" name="destinoCodigoPais" value={v.destinoCodigoPais} />
      <input type="hidden" name="latitude" value={v.latitude} />
      <input type="hidden" name="longitude" value={v.longitude} />
      <input type="hidden" name="fusoHorario" value={v.fusoHorario} />

      <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
        <div>
          <label htmlFor="viagem-inicio" className={CLASSE_ROTULO}>
            Data de início
          </label>
          <input
            id="viagem-inicio"
            name="dataInicio"
            type="date"
            value={v.dataInicio}
            min={modo === "criar" ? hoje : undefined}
            onChange={(e) => mudar("dataInicio", e.target.value)}
            className={CLASSE_CAMPO}
          />
        </div>
        <div>
          <label htmlFor="viagem-fim" className={CLASSE_ROTULO}>
            Data de fim
          </label>
          <input
            id="viagem-fim"
            name="dataFim"
            type="date"
            value={v.dataFim}
            min={v.dataInicio || undefined}
            onChange={(e) => mudar("dataFim", e.target.value)}
            className={CLASSE_CAMPO}
          />
        </div>
      </div>

      <div>
        <label htmlFor="viagem-orcamento" className={CLASSE_ROTULO}>
          Orçamento total (R$)
        </label>
        <input
          id="viagem-orcamento"
          name="orcamentoTotal"
          type="text"
          inputMode="decimal"
          value={v.orcamentoTotal}
          onChange={(e) => mudar("orcamentoTotal", e.target.value)}
          placeholder="ex.: 7.500,00"
          className={CLASSE_CAMPO}
        />
      </div>

      <div>
        <label htmlFor="viagem-moeda" className={CLASSE_ROTULO}>
          Moeda do destino
        </label>
        <select
          id="viagem-moeda"
          name="moeda"
          value={v.moeda}
          disabled={!temDestino}
          onChange={(e) => mudar("moeda", e.target.value)}
          className={CLASSE_CAMPO}
        >
          <option value="">Escolha a moeda</option>
          {MOEDAS.map((moeda) => (
            <option key={moeda} value={moeda}>
              {NOMES_MOEDAS[moeda]}
            </option>
          ))}
        </select>
        {!temDestino ? (
          <p className="mt-1 text-xs text-slate-500">Escolha o destino primeiro.</p>
        ) : semSugestao ? (
          <p className="mt-1 text-xs text-amber-700">
            Não temos a moeda deste país; escolha a que você vai usar (ex.: USD).
          </p>
        ) : (
          <p className="mt-1 text-xs text-slate-500">
            Sugerida pelo país do destino. Você pode trocar.
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 min-[400px]:flex-row min-[400px]:justify-end">
        <Link
          href={hrefCancelar}
          className="flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-base font-semibold text-slate-800 hover:bg-slate-100"
        >
          Cancelar
        </Link>
        <button
          type="submit"
          disabled={enviando}
          className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {enviando
            ? modo === "criar"
              ? "Criando viagem..."
              : "Salvando..."
            : modo === "criar"
              ? "Criar viagem"
              : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}
