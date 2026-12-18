import Link from "next/link";
import { Suspense } from "react";
import { Esqueleto } from "@/components/ui/esqueleto";
import { FormularioViagem } from "@/components/viagens/formulario-viagem";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { criarViagemAction } from "@/lib/viagens/actions";

export default function NovaViagemPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 underline-offset-4 hover:underline"
      >
        ← Minhas viagens
      </Link>
      <h1 className="mb-5 text-2xl font-bold text-slate-900">Nova viagem</h1>
      {/* A sessão é lida dentro do Suspense (cacheComponents). */}
      <Suspense fallback={<Esqueleto rotulo="Carregando formulário..." blocos={[16, 16, 16, 16]} />}>
        <Formulario />
      </Suspense>
    </main>
  );
}

async function Formulario() {
  // Confere a sessão no servidor, além do proxy (RN-04 da spec 001).
  await requireAuthenticatedUser();
  return <FormularioViagem acao={criarViagemAction} modo="criar" hrefCancelar="/" />;
}
