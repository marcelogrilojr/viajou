"use client";

import { useId, useRef, useState, useTransition } from "react";
import { apagarGastoAction } from "@/lib/gastos/actions";

/** RN-14: caixa de confirmação com "Apagar" e "Cancelar", no padrão da spec 002. */
export function ApagarGasto({
  viagemId,
  gastoId,
  descricao,
}: {
  viagemId: string;
  gastoId: string;
  descricao: string;
}) {
  const caixa = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const [erro, setErro] = useState<string | null>(null);
  const [apagando, startTransition] = useTransition();

  function confirmar() {
    setErro(null);
    startTransition(async () => {
      // Em caso de sucesso, a ação redireciona para a lista de gastos.
      const resultado = await apagarGastoAction(viagemId, gastoId);
      if (resultado?.erro) {
        setErro(resultado.erro);
        caixa.current?.close();
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => caixa.current?.showModal()}
        aria-label={`Apagar o gasto ${descricao}`}
        className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-red-300 bg-white px-3 text-sm font-semibold text-red-700 hover:bg-red-50"
      >
        Apagar
      </button>
      {erro ? (
        <p role="alert" className="w-full text-sm font-medium text-red-700">
          {erro}
        </p>
      ) : null}

      <dialog
        ref={caixa}
        aria-labelledby={idTitulo}
        className="m-auto w-[min(92vw,24rem)] rounded-2xl p-0 shadow-xl backdrop:bg-slate-900/50"
      >
        <div className="p-5">
          <h2 id={idTitulo} className="text-lg font-bold text-slate-900">
            Apagar este gasto?
          </h2>
          <p className="mt-2 text-sm text-slate-600">&ldquo;{descricao}&rdquo; sai da lista e do painel.</p>
          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              disabled={apagando}
              onClick={() => caixa.current?.close()}
              className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={apagando}
              onClick={confirmar}
              className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
            >
              {apagando ? "Apagando..." : "Apagar"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
