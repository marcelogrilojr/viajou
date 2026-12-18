import Link from "next/link";
import { Suspense } from "react";
import { Esqueleto } from "@/components/ui/esqueleto";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { FormularioViagem } from "@/components/viagens/formulario-viagem";
import { ViagemNaoEncontrada } from "@/components/viagens/viagem-nao-encontrada";
import { reaisParaCampo } from "@/lib/dinheiro";
import { editarViagemAction } from "@/lib/viagens/actions";
import { buscarViagem } from "@/lib/viagens/consultas";
import type { Viagem } from "@/lib/viagens/tipos";

export default function EditarViagemPage({
  params,
}: PageProps<"/viagens/[id]/editar">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<Esqueleto rotulo="Carregando viagem..." blocos={[10, 16, 16, 16, 16]} />}>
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
  if (!viagem) return <ViagemNaoEncontrada />;

  return (
    <>
      <Link
        href={`/viagens/${viagem.id}`}
        className="inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 underline-offset-4 hover:underline"
      >
        ← Voltar para a viagem
      </Link>
      <h1 className="mb-5 text-2xl font-bold text-slate-900">Editar viagem</h1>
      <FormularioViagem
        acao={editarViagemAction.bind(null, viagem.id)}
        modo="editar"
        hrefCancelar={`/viagens/${viagem.id}`}
        valoresIniciais={{
          nome: viagem.nome,
          destinoCidade: viagem.destino_cidade,
          destinoRegiao: viagem.destino_regiao ?? "",
          destinoPais: viagem.destino_pais,
          destinoCodigoPais: viagem.destino_codigo_pais,
          latitude: String(viagem.latitude),
          longitude: String(viagem.longitude),
          fusoHorario: viagem.fuso_horario,
          moeda: viagem.moeda_destino,
          dataInicio: viagem.data_inicio,
          dataFim: viagem.data_fim,
          orcamentoTotal: reaisParaCampo(viagem.orcamento_total_brl),
        }}
      />
    </>
  );
}
