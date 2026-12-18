"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { formatarReais, lerReais } from "@/lib/dinheiro";
import { CATEGORIAS, NOMES_CATEGORIAS, type Categoria } from "@/lib/gastos/categorias";
import type {
  EstadoFormularioOrcamento,
  ValoresFormularioOrcamento,
} from "@/lib/gastos/tipos";
import { avisoDeSoma } from "@/lib/painel/calculos";
import {
  CLASSE_AVISO,
  CLASSE_BOTAO_PRINCIPAL,
  CLASSE_BOTAO_SECUNDARIO,
  CLASSE_CAMPO,
  CLASSE_ERRO,
  CLASSE_ROTULO,
} from "./estilos";

/** Orçamento por categoria (RN-02 a RN-04), com a soma e o aviso da RN-03 enquanto a pessoa digita. */
export function FormularioOrcamento({
  acao,
  orcamentoTotal,
  valoresIniciais,
  hrefCancelar,
}: {
  acao: (
    estado: EstadoFormularioOrcamento,
    formData: FormData
  ) => Promise<EstadoFormularioOrcamento>;
  orcamentoTotal: number;
  valoresIniciais: ValoresFormularioOrcamento;
  hrefCancelar: string;
}) {
  const [estado, formAction, enviando] = useActionState(acao, {});
  // Sem JavaScript, a página volta do servidor com o estado do erro: começa pelos valores enviados.
  const [v, setV] = useState(estado.valores ?? valoresIniciais);

  // Campo vazio ou ainda inválido conta como zero na soma ao vivo; o servidor valida de verdade.
  const soma = CATEGORIAS.reduce((total, c) => total + (lerReais(v[c]) ?? 0), 0);
  const aviso = avisoDeSoma(soma, orcamentoTotal);
  const nenhumPreenchido = CATEGORIAS.every((c) => v[c] === "");

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {estado.erro ? (
        <div role="alert" className={CLASSE_ERRO}>
          {estado.erro}
        </div>
      ) : null}

      {nenhumPreenchido ? (
        <p className="text-sm text-slate-600">
          Divida os {formatarReais(orcamentoTotal)} da viagem entre as categorias.
        </p>
      ) : null}

      {CATEGORIAS.map((categoria: Categoria) => (
        <div key={categoria}>
          <label htmlFor={`orc-${categoria}`} className={CLASSE_ROTULO}>
            {NOMES_CATEGORIAS[categoria]} (R$)
          </label>
          <input
            id={`orc-${categoria}`}
            name={categoria}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            value={v[categoria]}
            onChange={(e) => setV((atual) => ({ ...atual, [categoria]: e.target.value }))}
            aria-invalid={estado.campo === categoria || undefined}
            className={CLASSE_CAMPO}
          />
        </div>
      ))}

      <div className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-800" aria-live="polite">
        <p>
          Soma das categorias: <strong>{formatarReais(soma)}</strong> de{" "}
          {formatarReais(orcamentoTotal)} (orçamento total).
        </p>
        <p className="mt-1 text-slate-600">Deixe em branco a categoria sem valor planejado.</p>
      </div>

      {aviso ? (
        <p role="status" className={CLASSE_AVISO}>
          <span aria-hidden="true">⚠️ </span>A soma das categorias ({formatarReais(aviso.soma)})
          passa do orçamento total ({formatarReais(aviso.total)}) em{" "}
          {formatarReais(aviso.excesso)}.
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-3 min-[400px]:flex-row min-[400px]:justify-end">
        <Link href={hrefCancelar} className={CLASSE_BOTAO_SECUNDARIO}>
          Cancelar
        </Link>
        <button type="submit" disabled={enviando} className={CLASSE_BOTAO_PRINCIPAL}>
          {enviando ? "Salvando..." : "Salvar orçamento"}
        </button>
      </div>
    </form>
  );
}
