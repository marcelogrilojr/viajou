import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { CLASSE_LINK_VOLTAR } from "@/components/gastos/estilos";
import { FormularioGasto } from "@/components/gastos/formulario-gasto";
import { GastoNaoEncontrado } from "@/components/gastos/gasto-nao-encontrado";
import { Esqueleto } from "@/components/ui/esqueleto";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { hojeNoFuso } from "@/lib/datas";
import { reaisParaCampo } from "@/lib/dinheiro";
import { editarGastoAction } from "@/lib/gastos/actions";
import { buscarGasto } from "@/lib/gastos/consultas";
import { moedasPermitidas } from "@/lib/gastos/validacao";
import { buscarViagem } from "@/lib/viagens/consultas";

export default function EditarGastoPage({
  params,
}: PageProps<"/viagens/[id]/gastos/[gastoId]/editar">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<Esqueleto rotulo="Carregando gasto..." blocos={[10, 12, 12, 12, 12]} />}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string; gastoId: string }> }) {
  const { id, gastoId } = await params;

  let dados;
  try {
    const viagem = await buscarViagem(id);
    const gasto = viagem ? await buscarGasto(viagem.id, gastoId) : null;
    dados = viagem && gasto ? { viagem, gasto } : null;
  } catch {
    return <TentarNovamente mensagem="Não foi possível carregar o gasto agora." />;
  }
  // RN-15: viagem ou gasto de outra conta → nenhum dado.
  if (!dados) return <GastoNaoEncontrado />;
  const { viagem, gasto } = dados;

  await io();
  const hoje = hojeNoFuso(viagem.fuso_horario);

  return (
    <>
      <Link href={`/viagens/${viagem.id}/gastos`} className={CLASSE_LINK_VOLTAR}>
        ← Voltar para os gastos
      </Link>
      <h1 className="text-2xl font-bold text-slate-900">Editar gasto</h1>
      <p className="mb-5 mt-1 text-sm text-slate-600">{viagem.nome}</p>
      <FormularioGasto
        acao={editarGastoAction.bind(null, viagem.id, gasto.id)}
        modo="editar"
        moedas={moedasPermitidas(viagem.moeda_destino, gasto.moeda_original)}
        dataMaxima={hoje}
        hrefCancelar={`/viagens/${viagem.id}/gastos`}
        valoresIniciais={{
          dataGasto: gasto.data_gasto,
          categoria: gasto.categoria,
          descricao: gasto.descricao,
          valor: reaisParaCampo(gasto.valor_original),
          moeda: gasto.moeda_original,
          cotacaoManual: "",
        }}
      />
    </>
  );
}
