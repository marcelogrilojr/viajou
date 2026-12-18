"use client";

import { useRef, useState, useTransition } from "react";
import { apagarViagemAction } from "@/lib/viagens/actions";

/** RN-25: caixa de confirmação com "Apagar" e "Cancelar". */
export function ApagarViagem({ viagemId }: { viagemId: string }) {
  const caixa = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [apagando, startTransition] = useTransition();

  function confirmar() {
    setErro(null);
    startTransition(async () => {
      // Em caso de sucesso, a ação redireciona para Minhas viagens.
      const resultado = await apagarViagemAction(viagemId);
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
        className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-red-300 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50"
      >
        Apagar viagem
      </button>
      {erro ? (
        <p role="alert" className="w-full text-sm font-medium text-red-700">
          {erro}
        </p>
      ) : null}

      <dialog
        ref={caixa}
        aria-labelledby="titulo-apagar"
        className="m-auto w-[min(92vw,24rem)] rounded-2xl p-0 shadow-xl backdrop:bg-slate-900/50"
      >
        <div className="p-5">
          <h2 id="titulo-apagar" className="text-lg font-bold text-slate-900">
            Apagar esta viagem?
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Os orçamentos e gastos dela também serão apagados.
          </p>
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
