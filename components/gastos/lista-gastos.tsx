import Link from "next/link";
import { formatarData } from "@/lib/datas";
import { formatarCotacao, formatarReais, formatarValorEmMoeda } from "@/lib/dinheiro";
import { NOMES_CATEGORIAS } from "@/lib/gastos/categorias";
import type { Gasto } from "@/lib/gastos/tipos";
import { ApagarGasto } from "./apagar-gasto";

/** Lista de gastos, do mais recente para o mais antigo (spec 003, Telas item 4). */
export function ListaGastos({ viagemId, gastos }: { viagemId: string; gastos: Gasto[] }) {
  if (gastos.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
        <p className="text-base font-semibold text-slate-900">Nenhum gasto lançado ainda.</p>
        <Link
          href={`/viagens/${viagemId}/gastos/novo`}
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white hover:bg-blue-800"
        >
          Lançar gasto
        </Link>
      </section>
    );
  }

  return (
    <ul className="space-y-3">
      {gastos.map((gasto) => (
        <li key={gasto.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                {formatarData(gasto.data_gasto)} · {NOMES_CATEGORIAS[gasto.categoria]}
              </p>
              <p className="mt-0.5 break-words font-semibold text-slate-900">{gasto.descricao}</p>
            </div>
            <p className="shrink-0 text-right text-base font-bold text-slate-900">
              {formatarReais(gasto.valor_brl)}
            </p>
          </div>

          {gasto.moeda_original !== "BRL" ? (
            <p className="mt-2 text-sm text-slate-600">
              {formatarValorEmMoeda(gasto.valor_original, gasto.moeda_original)} ·{" "}
              {gasto.cotacao_manual ? (
                <>
                  {formatarCotacao(gasto.moeda_original, gasto.taxa_cambio_para_brl)}{" "}
                  <span className="ml-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                    cotação manual
                  </span>
                </>
              ) : (
                <>
                  Cotação de {gasto.data_cotacao ? formatarData(gasto.data_cotacao) : "?"}:{" "}
                  {formatarCotacao(gasto.moeda_original, gasto.taxa_cambio_para_brl)}
                </>
              )}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={`/viagens/${viagemId}/gastos/${gasto.id}/editar`}
              aria-label={`Editar o gasto ${gasto.descricao}`}
              className="flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Editar
            </Link>
            <ApagarGasto viagemId={viagemId} gastoId={gasto.id} descricao={gasto.descricao} />
          </div>
        </li>
      ))}
    </ul>
  );
}
