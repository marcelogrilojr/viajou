import { BlocoRoteiro } from "@/components/roteiro/bloco-roteiro";
export const maxDuration = 120;

import Link from "next/link";
import { Suspense } from "react";
import { BlocoClima } from "@/components/clima/bloco-clima";
import { CreditosFontes } from "@/components/creditos-fontes";
import { BlocoFeriados } from "@/components/feriados/bloco-feriados";
import { BlocoCambio } from "@/components/painel/bloco-cambio";
import { BlocoPainel } from "@/components/painel/bloco-painel";
import { CartaoCotacao } from "@/components/painel/cartao-cotacao";
import { Esqueleto } from "@/components/ui/esqueleto";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { ApagarViagem } from "@/components/viagens/apagar-viagem";
import { SeloExemplo } from "@/components/viagens/lista-viagens";
import { ViagemNaoEncontrada } from "@/components/viagens/viagem-nao-encontrada";
import { formatarData, listarDias } from "@/lib/datas";
import { formatarReais } from "@/lib/dinheiro";
import { NOMES_MOEDAS } from "@/lib/moedas";
import { buscarViagem } from "@/lib/viagens/consultas";
import type { Viagem } from "@/lib/viagens/tipos";

export default function ViagemPage({ params }: PageProps<"/viagens/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 underline-offset-4 hover:underline"
      >
        ← Minhas viagens
      </Link>
      {/* A sessão e o id são lidos dentro do Suspense (cacheComponents). */}
      <Suspense fallback={<Esqueleto rotulo="Carregando viagem..." blocos={[28, 64]} />}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let viagem: Viagem | null;
  try {
    viagem = await buscarViagem(id);
  } catch {
    return <TentarNovamente mensagem="Não foi possível carregar a viagem agora." />;
  }
  // RN-20: não encontrada ou de outra conta → nenhum dado e nenhuma API externa.
  if (!viagem) return <ViagemNaoEncontrada />;

  const noBrasil = viagem.destino_codigo_pais === "BR";
  // RN-16 e RN-20: cotação de hoje e câmbio só para viagem em moeda estrangeira.
  const emOutraMoeda = viagem.moeda_destino !== "BRL";

  return (
    <>
      <Cabecalho viagem={viagem} />
      {/* Cada API no próprio Suspense (T7): uma lenta não segura a outra (RN-21). */}
      <div className="mt-6 space-y-8">
        {/* Spec 003: o Painel vem logo depois do cabeçalho (pergunta 14: a). */}
        <Suspense fallback={<Esqueleto rotulo="Carregando o painel..." blocos={[20, 20, 64, 60]} />}>
          <BlocoPainel
            viagem={viagem}
            cartaoCotacao={
              emOutraMoeda ? (
                <Suspense
                  fallback={
                    <div className="col-span-2 h-24 animate-pulse rounded-2xl bg-slate-200 min-[480px]:col-span-1">
                      <span className="sr-only">Carregando a cotação...</span>
                    </div>
                  }
                >
                  <CartaoCotacao moeda={viagem.moeda_destino} />
                </Suspense>
              ) : null
            }
            blocoCambio={
              emOutraMoeda ? (
                <Suspense fallback={<Esqueleto rotulo="Carregando o câmbio..." blocos={[56]} />}>
                  <BlocoCambio moeda={viagem.moeda_destino} fuso={viagem.fuso_horario} />
                </Suspense>
              ) : null
            }
          />
        </Suspense>
        <Suspense fallback={<Esqueleto rotulo="Carregando o clima..." blocos={[12, 60, 50]} />}>
          <BlocoClima viagem={viagem} />
        </Suspense>
        <Suspense fallback={<Esqueleto rotulo="Carregando roteiro e mala..." blocos={[28,64]} />}>
          <BlocoRoteiro viagem={viagem} />
        </Suspense>
        {/* RN-16: feriados só para destino no Brasil; fora dele, nenhuma chamada à BrasilAPI. */}
        {noBrasil ? (
          <Suspense fallback={<Esqueleto rotulo="Carregando os feriados..." blocos={[8, 20]} />}>
            <BlocoFeriados viagem={viagem} />
          </Suspense>
        ) : null}
      </div>
      <CreditosFontes feriados={noBrasil} cambio={emOutraMoeda} />
    </>
  );
}

function Cabecalho({ viagem }: { viagem: Viagem }) {
  const dias = listarDias(viagem.data_inicio, viagem.data_fim).length;
  const destino = [viagem.destino_cidade, viagem.destino_regiao, viagem.destino_pais]
    .filter(Boolean)
    .join(" · ");

  return (
    <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">
        {viagem.nome}
        {viagem.exemplo ? <SeloExemplo /> : null}
      </h1>
      <p className="mt-1 text-sm text-slate-600">{destino}</p>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div>
          <dt className="text-slate-500">Datas</dt>
          <dd className="font-medium text-slate-900">
            {formatarData(viagem.data_inicio)} a {formatarData(viagem.data_fim)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Duração</dt>
          <dd className="font-medium text-slate-900">
            {dias} {dias === 1 ? "dia" : "dias"}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Orçamento total</dt>
          <dd className="font-medium text-slate-900">
            {formatarReais(viagem.orcamento_total_brl)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Moeda do destino</dt>
          <dd className="font-medium text-slate-900">
            {NOMES_MOEDAS[viagem.moeda_destino]}
          </dd>
        </div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href={`/viagens/${viagem.id}/editar`}
          className="flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100"
        >
          Editar
        </Link>
        <ApagarViagem viagemId={viagem.id} />
        <a href="#roteiro" className="flex min-h-11 items-center px-3 font-semibold text-blue-700">Roteiro e mala ↓</a>
      </div>
    </header>
  );
}
