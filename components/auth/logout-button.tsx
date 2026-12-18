"use client";

import { useFormStatus } from "react-dom";
import { logoutAction } from "@/lib/auth/actions";

function BotaoSair() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Saindo..." : "Sair"}
    </button>
  );
}

/**
 * Encerra a sessão no servidor (Server Action) e volta para /login.
 */
export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <BotaoSair />
    </form>
  );
}
