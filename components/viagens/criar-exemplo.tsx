"use client";

import { useActionState } from "react";
import { criarViagemExemploAction } from "@/lib/exemplo/actions";

/** Botão "Criar viagem de exemplo" do estado vazio de Minhas viagens (RN-21, RN-25). */
export function CriarExemplo() {
  const [estado, formAction, criando] = useActionState(criarViagemExemploAction, {});

  return (
    <form action={formAction} className="mt-3">
      <button
        type="submit"
        name="exemplo"
        value="1"
        disabled={criando}
        className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-blue-700 bg-white px-5 text-base font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {criando ? "Criando viagem de exemplo..." : "Criar viagem de exemplo"}
      </button>
      <p className="mt-2 text-xs text-slate-500">
        Uma viagem fictícia a Buenos Aires, com orçamento e gastos, para você ver o painel. Dá para
        apagar depois.
      </p>
      {estado.erro ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700">
          {estado.erro}
        </p>
      ) : null}
    </form>
  );
}
