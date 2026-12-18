import Link from "next/link";
import type { ReactNode } from "react";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { formatarDiaMes } from "@/lib/datas";
import { formatarReais } from "@/lib/dinheiro";
import { listarGastos, listarOrcamentos } from "@/lib/gastos/consultas";
import { calcularPainel, type Painel } from "@/lib/painel/calculos";
import type { Viagem } from "@/lib/viagens/tipos";
import { GraficoAcumulado } from "./grafico-acumulado";
import { GraficoPlanejadoReal } from "./grafico-planejado-real";
import { TabelaPainel } from "./tabela-painel";

/**
 * Painel da viagem (spec 003, RN-16 a RN-19). Os números vêm só do banco (valores em reais
 * guardados); a cotação de hoje e o câmbio de 90 dias chegam pelos slots, cada um no
 * próprio Suspense, para uma falha da Frankfurter não derrubar o painel (RN-26).
 */
export async function BlocoPainel({
  viagem,
  cartaoCotacao,
  blocoCambio,
}: {
  viagem: Viagem;
  cartaoCotacao?: ReactNode;
  blocoCambio?: ReactNode;
}) {
  let painel: Painel;
  try {
    const [planejados, gastos] = await Promise.all([
      listarOrcamentos(viagem.id),
      listarGastos(viagem.id),
    ]);
    painel = calcularPainel(viagem.orcamento_total_brl, planejados, gastos);
  } catch {
    return (
      <section aria-labelledby="titulo-painel" className="space-y-3">
        <TituloPainel />
        <TentarNovamente mensagem="Não foi possível carregar os gastos agora." />
      </section>
    );
  }

  const { cartoes } = painel;

  return (
    <section aria-labelledby="titulo-painel" className="space-y-4">
      <TituloPainel />

      <dl className="grid grid-cols-2 gap-3">
        <Cartao titulo="Orçamento" valor={formatarReais(cartoes.orcamento)} />
        <Cartao titulo="Total gasto" valor={formatarReais(cartoes.totalGasto)} />
        {cartoes.passouDoOrcamento ? (
          <div className="rounded-2xl border border-red-300 bg-red-50 p-4">
            <dt className="text-xs font-medium text-red-800">Restante</dt>
            <dd className="mt-1 text-base font-bold text-red-800">
              <span aria-hidden="true">⚠️ </span>Passou {formatarReais(-cartoes.restante)} do
              orçamento
            </dd>
          </div>
        ) : (
          <Cartao titulo="Restante" valor={formatarReais(cartoes.restante)} />
        )}
        {cartaoCotacao}
      </dl>

      {painel.avisoSoma ? (
        <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span aria-hidden="true">⚠️ </span>A soma das categorias (
          {formatarReais(painel.avisoSoma.soma)}) passa do orçamento total (
          {formatarReais(painel.avisoSoma.total)}) em {formatarReais(painel.avisoSoma.excesso)}.
        </p>
      ) : null}

      {painel.alertas.length > 0 ? (
        <ul aria-label="Alertas de categoria" className="space-y-2">
          {painel.alertas.map((alerta) => (
            <li
              key={alerta.categoria}
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
            >
              <span aria-hidden="true">⚠️ </span>
              {alerta.nome} passou {formatarReais(alerta.excesso)} do planejado (
              {formatarReais(alerta.real)} de {formatarReais(alerta.planejado)}).
            </li>
          ))}
        </ul>
      ) : null}

      {painel.temGastos || painel.temPlanejado ? (
        <div className="space-y-2">
          <GraficoPlanejadoReal linhas={painel.porCategoria} />
          <TabelaPainel
            legenda="Planejado x real por categoria, em reais"
            colunas={["Categoria", "Planejado", "Real"]}
            linhas={painel.porCategoria.map((l) => [
              l.nome,
              formatarReais(l.planejado),
              formatarReais(l.real),
            ])}
          />
        </div>
      ) : null}

      {painel.temGastos ? (
        <div className="space-y-2">
          <GraficoAcumulado pontos={painel.acumulado} orcamento={cartoes.orcamento} />
          <TabelaPainel
            legenda="Gasto acumulado por dia, em reais"
            colunas={["Dia", "Gasto no dia", "Acumulado"]}
            linhas={painel.acumulado.map((p) => [
              formatarDiaMes(p.data),
              formatarReais(p.doDia),
              formatarReais(p.acumulado),
            ])}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
          <p className="text-base font-semibold text-slate-900">Nenhum gasto lançado ainda.</p>
          <Link
            href={`/viagens/${viagem.id}/gastos/novo`}
            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white hover:bg-blue-800"
          >
            Lançar primeiro gasto
          </Link>
        </div>
      )}

      {blocoCambio}

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/viagens/${viagem.id}/gastos`}
          className="flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100"
        >
          Ver gastos
        </Link>
        <Link
          href={`/viagens/${viagem.id}/orcamento`}
          className="flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100"
        >
          Editar orçamento por categoria
        </Link>
      </div>
    </section>
  );
}

function TituloPainel() {
  return (
    <h2 id="titulo-painel" className="text-lg font-bold text-slate-900">
      Painel
    </h2>
  );
}

export function Cartao({ titulo, valor, detalhe }: { titulo: string; valor: string; detalhe?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <dt className="text-xs font-medium text-slate-500">{titulo}</dt>
      <dd className="mt-1 text-base font-bold text-slate-900">{valor}</dd>
      {detalhe ? <dd className="mt-0.5 text-xs text-slate-500">{detalhe}</dd> : null}
    </div>
  );
}
