import Link from "next/link";
import { Suspense } from "react";
import { CreditosFontes } from "@/components/creditos-fontes";
import { CLASSE_LINK_VOLTAR } from "@/components/gastos/estilos";
import { ListaGastos } from "@/components/gastos/lista-gastos";
import { Esqueleto } from "@/components/ui/esqueleto";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { ViagemNaoEncontrada } from "@/components/viagens/viagem-nao-encontrada";
import { formatarReais } from "@/lib/dinheiro";
import { listarGastos } from "@/lib/gastos/consultas";
import { buscarViagem } from "@/lib/viagens/consultas";

export default function GastosPage({ params }: PageProps<"/viagens/[id]/gastos">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<Esqueleto rotulo="Carregando gastos..." blocos={[10, 20, 20, 20]} />}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let viagem;
  try {
    viagem = await buscarViagem(id);
  } catch {
    return <TentarNovamente mensagem="Não foi possível carregar a viagem agora." />;
  }
  if (!viagem) return <ViagemNaoEncontrada />;

  let gastos;
  try {
    gastos = await listarGastos(viagem.id);
  } catch {
    gastos = null;
  }
  const total = gastos?.reduce((soma, g) => soma + Math.round(g.valor_brl * 100), 0) ?? 0;

  return (
    <>
      <Link href={`/viagens/${viagem.id}`} className={CLASSE_LINK_VOLTAR}>
        ← Voltar para a viagem
      </Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gastos</h1>
          <p className="mt-1 text-sm text-slate-600">
            {viagem.nome}
            {gastos && gastos.length > 0 ? ` · total ${formatarReais(total / 100)}` : ""}
          </p>
        </div>
        {gastos && gastos.length > 0 ? (
          <Link
            href={`/viagens/${viagem.id}/gastos/novo`}
            className="flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Lançar gasto
          </Link>
        ) : null}
      </div>

      {gastos ? (
        <ListaGastos viagemId={viagem.id} gastos={gastos} />
      ) : (
        <TentarNovamente mensagem="Não foi possível carregar os gastos agora." />
      )}

      <CreditosFontes clima={false} feriados={false} cambio={viagem.moeda_destino !== "BRL"} />
    </>
  );
}
