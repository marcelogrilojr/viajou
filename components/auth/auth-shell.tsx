import Link from "next/link";
import type { ReactNode } from "react";

type AuthShellProps = {
  titulo: string;
  subtitulo: string;
  children: ReactNode;
  rodapeTexto: string;
  rodapeLinkTexto: string;
  rodapeHref: "/login" | "/cadastro";
};

/**
 * Moldura compartilhada pelas telas públicas de autenticação, pensada para telas a partir de 360 px.
 */
export function AuthShell({
  titulo,
  subtitulo,
  children,
  rodapeTexto,
  rodapeLinkTexto,
  rodapeHref,
}: AuthShellProps) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <p className="text-sm font-semibold tracking-wide text-blue-700 uppercase">
            Viajou!
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{titulo}</h1>
          <p className="mt-2 text-sm text-slate-600">{subtitulo}</p>
        </div>

        {children}

        <p className="mt-6 text-center text-sm text-slate-600">
          {rodapeTexto}{" "}
          <Link
            href={rodapeHref}
            className="inline-flex min-h-11 items-center font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-800"
          >
            {rodapeLinkTexto}
          </Link>
        </p>
      </div>
    </main>
  );
}
