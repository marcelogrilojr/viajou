import { buscarCotacaoDeHoje, type Cotacao } from "@/lib/apis/frankfurter";
import { formatarData } from "@/lib/datas";
import { formatarCotacao } from "@/lib/dinheiro";
import { AVISO_COTACAO_REFERENCIA } from "@/lib/gastos/textos";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import type { Moeda } from "@/lib/moedas";

/**
 * Cartão "Cotação de hoje" (RN-16, RN-10A, RN-10B). Fica no próprio Suspense:
 * se a Frankfurter falhar, só este cartão mostra o erro (RN-26).
 */
export async function CartaoCotacao({ moeda }: { moeda: Moeda }) {
  let cotacao: Cotacao;
  try {
    cotacao = await buscarCotacaoDeHoje(moeda);
  } catch {
    return (
      <div className="col-span-2">
        <dt className="sr-only">Cotação de hoje</dt>
        <dd>
          <TentarNovamente mensagem="Não foi possível carregar a cotação agora." />
        </dd>
      </div>
    );
  }

  return (
    <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-4 min-[480px]:col-span-1">
      <dt className="text-xs font-medium text-slate-500">Cotação de hoje</dt>
      <dd className="mt-1 text-base font-bold text-slate-900">
        {formatarCotacao(moeda, cotacao.taxa)}
      </dd>
      <dd className="mt-0.5 text-xs text-slate-500">Cotação de {formatarData(cotacao.dataCotacao)}</dd>
      <dd className="mt-2 text-xs text-slate-600">{AVISO_COTACAO_REFERENCIA}</dd>
    </div>
  );
}
