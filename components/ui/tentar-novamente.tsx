"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/**
 * Mensagem de erro amigável com botão que pede os dados de novo ao servidor.
 */
export function TentarNovamente({ mensagem }: { mensagem: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center"
    >
      <p className="text-sm font-medium text-red-800">{mensagem}</p>
      <button
        type="button"
        disabled={isPending}
        onClick={() => startTransition(() => router.refresh())}
        className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Tentando..." : "Tentar novamente"}
      </button>
    </div>
  );
}
