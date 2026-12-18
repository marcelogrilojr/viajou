import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { buscarFeriados } from "@/lib/apis/brasilapi-feriados";
import { diaDaSemana, formatarData } from "@/lib/datas";
import {
  anosDoPeriodo,
  classificarEmenda,
  feriadosNoPeriodo,
  textoEmenda,
  type Feriado,
} from "@/lib/feriados/regra";
import type { Viagem } from "@/lib/viagens/tipos";

/**
 * Feriados nacionais do período (RN-16 a RN-19). A página só renderiza este bloco para destino BR,
 * então a BrasilAPI nunca é chamada para outros países.
 */
export async function BlocoFeriados({ viagem }: { viagem: Viagem }) {
  let todos: Feriado[];
  try {
    // RN-17: um pedido por ano do período (dois se a viagem atravessa a virada do ano).
    const porAno = await Promise.all(
      anosDoPeriodo(viagem.data_inicio, viagem.data_fim).map((ano) => buscarFeriados(ano))
    );
    todos = porAno.flat();
  } catch {
    return (
      <Moldura>
        <TentarNovamente mensagem="Não foi possível carregar os feriados agora." />
      </Moldura>
    );
  }

  const feriados = feriadosNoPeriodo(todos, viagem.data_inicio, viagem.data_fim);

  return (
    <Moldura>
      {feriados.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-600">
          Nenhum feriado nacional no período da viagem.
        </p>
      ) : (
        <ul className="space-y-2">
          {feriados.map((feriado) => {
            const emenda = textoEmenda(classificarEmenda(feriado.data));
            return (
              <li
                key={`${feriado.data}-${feriado.nome}`}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <p className="font-semibold text-slate-900">{feriado.nome}</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  {formatarData(feriado.data)} · {diaDaSemana(feriado.data)}
                </p>
                {emenda ? (
                  <p className="mt-2 inline-flex rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
                    {emenda}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </Moldura>
  );
}

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <section aria-labelledby="titulo-feriados" className="space-y-3">
      <h2 id="titulo-feriados" className="text-lg font-bold text-slate-900">
        Feriados
      </h2>
      {children}
      <p className="text-xs text-slate-500">
        Só feriados nacionais. Feriados estaduais e municipais não aparecem.
      </p>
    </section>
  );
}
