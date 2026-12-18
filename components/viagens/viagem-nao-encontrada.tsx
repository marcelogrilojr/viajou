import Link from "next/link";

/** RN-20: id inválido, inexistente ou de outra conta. Nenhum dado e nenhuma API externa. */
export function ViagemNaoEncontrada() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
      <h1 className="text-lg font-bold text-slate-900">Viagem não encontrada</h1>
      <p className="mt-1 text-sm text-slate-600">
        Ela pode ter sido apagada ou o endereço está errado.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white hover:bg-blue-800"
      >
        Ver minhas viagens
      </Link>
    </section>
  );
}
