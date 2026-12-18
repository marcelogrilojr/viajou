import Link from "next/link";
import { Suspense } from "react";
import { CLASSE_LINK_VOLTAR } from "@/components/gastos/estilos";
import { FormularioOrcamento } from "@/components/gastos/formulario-orcamento";
import { Esqueleto } from "@/components/ui/esqueleto";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { ViagemNaoEncontrada } from "@/components/viagens/viagem-nao-encontrada";
import { reaisParaCampo } from "@/lib/dinheiro";
import { salvarOrcamentoAction } from "@/lib/gastos/actions";
import { CATEGORIAS } from "@/lib/gastos/categorias";
import { listarOrcamentos } from "@/lib/gastos/consultas";
import type { ValoresFormularioOrcamento } from "@/lib/gastos/tipos";
import { buscarViagem } from "@/lib/viagens/consultas";

export default function OrcamentoPage({ params }: PageProps<"/viagens/[id]/orcamento">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<Esqueleto rotulo="Carregando orçamento..." blocos={[10, 12, 12, 12, 12, 12]} />}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let dados;
  try {
    const viagem = await buscarViagem(id);
    dados = viagem ? { viagem, orcamentos: await listarOrcamentos(viagem.id) } : null;
  } catch {
    return <TentarNovamente mensagem="Não foi possível carregar o orçamento agora." />;
  }
  if (!dados) return <ViagemNaoEncontrada />;
  const { viagem, orcamentos } = dados;

  const valoresIniciais = Object.fromEntries(
    CATEGORIAS.map((categoria) => {
      const linha = orcamentos.find((o) => o.categoria === categoria);
      return [categoria, linha ? reaisParaCampo(linha.valor_planejado_brl) : ""];
    })
  ) as ValoresFormularioOrcamento;

  return (
    <>
      <Link href={`/viagens/${viagem.id}`} className={CLASSE_LINK_VOLTAR}>
        ← Voltar para a viagem
      </Link>
      <h1 className="text-2xl font-bold text-slate-900">Orçamento por categoria</h1>
      <p className="mb-5 mt-1 text-sm text-slate-600">{viagem.nome}</p>
      <FormularioOrcamento
        acao={salvarOrcamentoAction.bind(null, viagem.id)}
        orcamentoTotal={viagem.orcamento_total_brl}
        valoresIniciais={valoresIniciais}
        hrefCancelar={`/viagens/${viagem.id}`}
      />
    </>
  );
}
