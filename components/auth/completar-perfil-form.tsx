"use client";

import { useActionState } from "react";
import {
  completarPerfilAction,
  type AuthActionState,
} from "@/lib/auth/actions";

const INITIAL_STATE: AuthActionState = {};

/**
 * Para a conta que foi criada no Auth mas ficou sem username (ex.: username já em uso no cadastro).
 */
export function CompletarPerfilForm() {
  const [state, formAction, isPending] = useActionState(
    completarPerfilAction,
    INITIAL_STATE
  );

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
      noValidate
    >
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Falta escolher o seu username
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Ele é único e definitivo: não poderá ser alterado depois.
        </p>
      </div>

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
          htmlFor="perfil-username"
          className="mb-1.5 block text-sm font-medium text-slate-800"
        >
          Username
        </label>
        <input
          id="perfil-username"
          name="username"
          type="text"
          required
          autoComplete="username"
          defaultValue={state.fields?.username ?? ""}
          placeholder="ex.: julia_viaja"
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-blue-700 px-4 text-base font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Salvando..." : "Salvar username"}
      </button>
    </form>
  );
}
