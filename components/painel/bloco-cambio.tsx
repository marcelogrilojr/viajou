import { io } from "next/cache";
import { buscarSerieCambio, type PontoCambio } from "@/lib/apis/frankfurter";
import { formatarData, hojeNoFuso, somarDias } from "@/lib/datas";
import { formatarCotacao } from "@/lib/dinheiro";
import type { Moeda } from "@/lib/moedas";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { GraficoCambio } from "./grafico-cambio";
import { TabelaPainel } from "./tabela-painel";

const DIAS_DO_GRAFICO = 90;

/**
 * Câmbio dos últimos 90 dias (RN-20), no próprio Suspense: se a Frankfurter falhar,
 * só este bloco mostra o erro (RN-26).
 */
export async function BlocoCambio({ moeda, fuso }: { moeda: Moeda; fuso: string }) {
  // A hora só é lida no momento do pedido (cacheComponents); "hoje" entra na chave do cache.
  await io();
  const hoje = hojeNoFuso(fuso);
  const de = somarDias(hoje, -DIAS_DO_GRAFICO);

  let serie: PontoCambio[];
  try {
    serie = await buscarSerieCambio(moeda, de, hoje);
  } catch {
    return <TentarNovamente mensagem="Não foi possível carregar o câmbio dos últimos 90 dias agora." />;
  }

  const menor = serie.reduce((a, b) => (b.taxa < a.taxa ? b : a));
  const maior = serie.reduce((a, b) => (b.taxa > a.taxa ? b : a));
  const ultima = serie[serie.length - 1];

  return (
    <div className="space-y-2">
      <GraficoCambio moeda={moeda} serie={serie} />
      <p className="text-sm text-slate-700">
        Menor: {formatarCotacao(moeda, menor.taxa)} ({formatarData(menor.data)}) · Maior:{" "}
        {formatarCotacao(moeda, maior.taxa)} ({formatarData(maior.data)}) · Última:{" "}
        {formatarCotacao(moeda, ultima.taxa)} ({formatarData(ultima.data)})
      </p>
      <TabelaPainel
        legenda={`Cotação de 1 ${moeda} em reais nos últimos 90 dias`}
        colunas={["Dia", `R$ por 1 ${moeda}`]}
        linhas={[...serie].reverse().map((p) => [formatarData(p.data), formatarCotacao(moeda, p.taxa)])}
      />
    </div>
  );
}
