import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { CLASSE_LINK_VOLTAR } from "@/components/gastos/estilos";
import { FormularioGasto } from "@/components/gastos/formulario-gasto";
import { Esqueleto } from "@/components/ui/esqueleto";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { ViagemNaoEncontrada } from "@/components/viagens/viagem-nao-encontrada";
import { hojeNoFuso } from "@/lib/datas";
import { criarGastoAction } from "@/lib/gastos/actions";
import { moedasPermitidas } from "@/lib/gastos/validacao";
import { buscarViagem } from "@/lib/viagens/consultas";
import type { Viagem } from "@/lib/viagens/tipos";

export default function NovoGastoPage({ params }: PageProps<"/viagens/[id]/gastos/novo">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<Esqueleto rotulo="Carregando..." blocos={[10, 12, 12, 12, 12]} />}>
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

  // A hora só é lida depois da sessão, no momento do pedido (cacheComponents).
  await io();
  const hoje = hojeNoFuso(viagem.fuso_horario);

  return (
    <>
      <Link href={`/viagens/${viagem.id}/gastos`} className={CLASSE_LINK_VOLTAR}>
        ← Voltar para os gastos
      </Link>
      <h1 className="text-2xl font-bold text-slate-900">Lançar gasto</h1>
      <p className="mb-5 mt-1 text-sm text-slate-600">{viagem.nome}</p>
      <FormularioGasto
        acao={criarGastoAction.bind(null, viagem.id)}
        modo="criar"
        moedas={moedasPermitidas(viagem.moeda_destino)}
        dataMaxima={hoje}
        hrefCancelar={`/viagens/${viagem.id}/gastos`}
        valoresIniciais={{
          dataGasto: hoje,
          categoria: "",
          descricao: "",
          valor: "",
          moeda: viagem.moeda_destino,
          cotacaoManual: "",
        }}
      />
    </>
  );
}
