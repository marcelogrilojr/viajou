import Link from "next/link";
import { formatarData } from "@/lib/datas";
import { formatarReais } from "@/lib/dinheiro";
import type { ViagensSeparadas } from "@/lib/viagens/consultas";
import type { Viagem } from "@/lib/viagens/tipos";
import { CriarExemplo } from "./criar-exemplo";

const CLASSE_BOTAO_PRIMARIO =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white hover:bg-blue-800";

/**
 * Minhas viagens (RN-08 e RN-09): "Próximas viagens" e, no fim, "Viagens passadas".
 */
export function ListaViagens({ viagens }: { viagens: ViagensSeparadas }) {
  const { proximas, passadas } = viagens;

  if (proximas.length === 0 && passadas.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
        <p className="text-4xl" aria-hidden="true">
          🧳
        </p>
        <h2 className="mt-3 text-lg font-bold text-slate-900">
          Você ainda não tem viagens
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Crie a sua primeira viagem para ver o clima do destino, converter a
          moeda e acompanhar se o dinheiro vai dar.
        </p>
        <Link href="/viagens/nova" className={`mt-5 ${CLASSE_BOTAO_PRIMARIO}`}>
          Criar primeira viagem
        </Link>
        {/* Spec 003, RN-21: o botão aparece sempre que a conta não tem viagens (pergunta 5: a). */}
        <CriarExemplo />
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">Próximas viagens</h2>
          <Link href="/viagens/nova" className={CLASSE_BOTAO_PRIMARIO}>
            Nova viagem
          </Link>
        </div>
        {proximas.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-600">
            Nenhuma viagem pela frente.
          </p>
        ) : (
          <ListaDeCartoes viagens={proximas} />
        )}
      </section>

      {passadas.length > 0 ? (
        <section>
          <h2 className="mb-3 text-lg font-bold text-slate-900">Viagens passadas</h2>
          <ListaDeCartoes viagens={passadas} />
        </section>
      ) : null}
    </div>
  );
}

function ListaDeCartoes({ viagens }: { viagens: Viagem[] }) {
  return (
    <ul className="space-y-3">
      {viagens.map((viagem) => (
        <li key={viagem.id}>
          <Link
            href={`/viagens/${viagem.id}`}
            className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50/40"
          >
            <p className="font-semibold text-slate-900">
              {viagem.nome}
              {viagem.exemplo ? <SeloExemplo /> : null}
            </p>
            <p className="mt-0.5 text-sm text-slate-600">
              {[viagem.destino_cidade, viagem.destino_regiao, viagem.destino_pais]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="mt-1 flex flex-wrap justify-between gap-x-3 text-sm text-slate-500">
              <span>
                {formatarData(viagem.data_inicio)} a {formatarData(viagem.data_fim)}
              </span>
              <span className="font-medium text-slate-700">
                {formatarReais(viagem.orcamento_total_brl)}
              </span>
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** RN-23: a viagem de exemplo aparece com o selo "Exemplo". */
export function SeloExemplo() {
  return (
    <span className="ml-2 inline-block rounded-full bg-violet-100 px-2 py-0.5 align-middle text-xs font-semibold text-violet-800">
      Exemplo
    </span>
  );
}
