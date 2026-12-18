import Link from "next/link";

/** RN-15: id inválido, inexistente, de outra viagem ou de outra conta. Nenhum dado. */
export function GastoNaoEncontrado({ viagemId }: { viagemId?: string }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
      <h1 className="text-lg font-bold text-slate-900">Gasto não encontrado</h1>
      <p className="mt-1 text-sm text-slate-600">
        Ele pode ter sido apagado ou o endereço está errado.
      </p>
      <Link
        href={viagemId ? `/viagens/${viagemId}` : "/"}
        className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white hover:bg-blue-800"
      >
        {viagemId ? "Voltar para a viagem" : "Ver minhas viagens"}
      </Link>
    </section>
  );
}
