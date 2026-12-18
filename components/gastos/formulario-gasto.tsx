"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CATEGORIAS, NOMES_CATEGORIAS } from "@/lib/gastos/categorias";
import type { EstadoFormularioGasto, ValoresFormularioGasto } from "@/lib/gastos/tipos";
import { AVISO_COTACAO_REFERENCIA } from "@/lib/gastos/textos";
import { NOMES_MOEDAS, type Moeda } from "@/lib/moedas";
import {
  CLASSE_AVISO,
  CLASSE_BOTAO_PRINCIPAL,
  CLASSE_BOTAO_SECUNDARIO,
  CLASSE_CAMPO,
  CLASSE_ERRO,
  CLASSE_ROTULO,
} from "./estilos";

/**
 * Lançar e editar gasto (RN-05 a RN-13). Só o servidor calcula a cotação e o valor em reais;
 * se a Frankfurter falhar, aparece o campo de cotação manual (RN-11).
 */
export function FormularioGasto({
  acao,
  modo,
  moedas,
  valoresIniciais,
  dataMaxima,
  hrefCancelar,
}: {
  acao: (estado: EstadoFormularioGasto, formData: FormData) => Promise<EstadoFormularioGasto>;
  modo: "criar" | "editar";
  /** BRL, a moeda da viagem e, na edição, a moeda que o gasto já tinha (RN-06, RN-06A). */
  moedas: Moeda[];
  valoresIniciais: ValoresFormularioGasto;
  /** Hoje no fuso do destino (RN-07); o servidor confere de novo. */
  dataMaxima: string;
  hrefCancelar: string;
}) {
  const [estado, formAction, enviando] = useActionState(acao, {});
  // Sem JavaScript, a página volta do servidor com o estado do erro: começa pelos valores enviados.
  const [v, setV] = useState<ValoresFormularioGasto>(estado.valores ?? valoresIniciais);

  const soReais = moedas.length === 1;
  const moedaEstrangeira = v.moeda !== "" && v.moeda !== "BRL";
  const mostrarCotacaoManual = Boolean(estado.precisaCotacaoManual) && moedaEstrangeira;

  function mudar(campo: keyof ValoresFormularioGasto, valor: string) {
    setV((atual) => ({ ...atual, [campo]: valor }));
  }

  const invalido = (campo: keyof ValoresFormularioGasto) =>
    estado.campo === campo || undefined;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {estado.erro ? (
        <div role="alert" className={CLASSE_ERRO}>
          {estado.erro}
        </div>
      ) : null}

      <div>
        <label htmlFor="gasto-data" className={CLASSE_ROTULO}>
          Data do gasto
        </label>
        <input
          id="gasto-data"
          name="dataGasto"
          type="date"
          max={dataMaxima}
          value={v.dataGasto}
          onChange={(e) => mudar("dataGasto", e.target.value)}
          aria-invalid={invalido("dataGasto")}
          className={CLASSE_CAMPO}
        />
        <p className="mt-1 text-xs text-slate-500">Pode ser antes da viagem; nunca depois de hoje.</p>
      </div>

      <div>
        <label htmlFor="gasto-categoria" className={CLASSE_ROTULO}>
          Categoria
        </label>
        <select
          id="gasto-categoria"
          name="categoria"
          value={v.categoria}
          onChange={(e) => mudar("categoria", e.target.value)}
          aria-invalid={invalido("categoria")}
          className={CLASSE_CAMPO}
        >
          <option value="">Escolha a categoria</option>
          {CATEGORIAS.map((c) => (
            <option key={c} value={c}>
              {NOMES_CATEGORIAS[c]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="gasto-descricao" className={CLASSE_ROTULO}>
          Descrição
        </label>
        <input
          id="gasto-descricao"
          name="descricao"
          maxLength={80}
          placeholder="Ex.: Jantar em Palermo"
          value={v.descricao}
          onChange={(e) => mudar("descricao", e.target.value)}
          aria-invalid={invalido("descricao")}
          className={CLASSE_CAMPO}
        />
      </div>

      <div className={soReais ? "" : "grid grid-cols-[1fr_auto] gap-3"}>
        <div>
          <label htmlFor="gasto-valor" className={CLASSE_ROTULO}>
            Valor{soReais ? " (R$)" : ""}
          </label>
          <input
            id="gasto-valor"
            name="valor"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            value={v.valor}
            onChange={(e) => mudar("valor", e.target.value)}
            aria-invalid={invalido("valor")}
            className={CLASSE_CAMPO}
          />
        </div>
        {soReais ? (
          // RN-06: viagem em reais não mostra o campo de moeda.
          <input type="hidden" name="moeda" value="BRL" />
        ) : (
          <div>
            <label htmlFor="gasto-moeda" className={CLASSE_ROTULO}>
              Moeda
            </label>
            <select
              id="gasto-moeda"
              name="moeda"
              value={v.moeda}
              onChange={(e) => mudar("moeda", e.target.value)}
              aria-invalid={invalido("moeda")}
              className={CLASSE_CAMPO}
            >
              {moedas.map((m) => (
                <option key={m} value={m} title={NOMES_MOEDAS[m]}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {moedaEstrangeira ? (
        <p className="text-sm text-slate-600">
          O app converte para reais com a cotação da data do gasto. {AVISO_COTACAO_REFERENCIA}
        </p>
      ) : null}

      {mostrarCotacaoManual ? (
        <div className={CLASSE_AVISO}>
          <label htmlFor="gasto-cotacao" className="mb-1.5 block text-sm font-semibold">
            Cotação (R$ por 1 {v.moeda})
          </label>
          <input
            id="gasto-cotacao"
            name="cotacaoManual"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ex.: 0,0046"
            value={v.cotacaoManual}
            onChange={(e) => mudar("cotacaoManual", e.target.value)}
            aria-invalid={invalido("cotacaoManual")}
            aria-describedby="gasto-cotacao-aviso"
            className={CLASSE_CAMPO}
          />
          <p id="gasto-cotacao-aviso" className="mt-1.5 text-sm">
            <span aria-hidden="true">⚠️ </span>Esta cotação foi digitada por você e não é oficial.
            Para tentar a cotação oficial de novo, deixe o campo vazio e salve.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col-reverse gap-3 min-[400px]:flex-row min-[400px]:justify-end">
        <Link href={hrefCancelar} className={CLASSE_BOTAO_SECUNDARIO}>
          Cancelar
        </Link>
        <button type="submit" disabled={enviando} className={CLASSE_BOTAO_PRINCIPAL}>
          {enviando ? "Salvando..." : modo === "criar" ? "Lançar gasto" : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}
