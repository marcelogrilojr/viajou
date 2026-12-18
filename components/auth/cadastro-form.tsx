"use client";

import { useActionState } from "react";
import { cadastroAction, type AuthActionState } from "@/lib/auth/actions";

const INITIAL_STATE: AuthActionState = {};

/**
 * Formulário de cadastro com username único e definitivo, e-mail e senha (mínimo 6 caracteres).
 */
export function CadastroForm() {
  const [state, formAction, isPending] = useActionState(
    cadastroAction,
    INITIAL_STATE
  );

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {state.error}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="cadastro-username"
          className="mb-1.5 block text-sm font-medium text-slate-800"
        >
          Username
        </label>
        <input
          id="cadastro-username"
          name="username"
          type="text"
          required
          autoComplete="username"
          defaultValue={state.fields?.username ?? ""}
          placeholder="ex.: julia_viaja"
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
        <p className="mt-1 text-xs text-slate-500">
          Único e definitivo (sem espaços; não poderá ser alterado depois).
        </p>
      </div>

      <div>
        <label
          htmlFor="cadastro-email"
          className="mb-1.5 block text-sm font-medium text-slate-800"
        >
          E-mail
        </label>
        <input
          id="cadastro-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.fields?.email ?? ""}
          placeholder="voce@exemplo.com"
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div>
        <label
          htmlFor="cadastro-password"
          className="mb-1.5 block text-sm font-medium text-slate-800"
        >
          Senha
        </label>
        <input
          id="cadastro-password"
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="Mínimo de 6 caracteres"
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-blue-700 px-4 text-base font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Criando conta..." : "Criar conta"}
      </button>
    </form>
  );
}
