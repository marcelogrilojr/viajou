import { io } from "next/cache";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { buscarHistorico } from "@/lib/apis/open-meteo-historico";
import { buscarPrevisao } from "@/lib/apis/open-meteo-previsao";
import { decidirFonteClima } from "@/lib/clima/regra";
import { formatarData, formatarDiaMes, hojeNoFuso } from "@/lib/datas";
import type { Viagem } from "@/lib/viagens/tipos";
import { GraficoChuva } from "./grafico-chuva";
import { GraficoTemperatura } from "./grafico-temperatura";
import { TabelaClima } from "./tabela-clima";
import type { LinhaClima, TipoChuva } from "./tipos";

/**
 * Clima do período (RN-10 a RN-15). Carrega dentro do próprio Suspense (T7):
 * se a API falhar, só este bloco mostra o erro (RN-21).
 */
export async function BlocoClima({ viagem }: { viagem: Viagem }) {
  // "Hoje" no fuso do destino (T5), calculado na requisição e fora das funções com cache.
  await io();
  const hoje = hojeNoFuso(viagem.fuso_horario);
  const fonte = decidirFonteClima(viagem.data_inicio, viagem.data_fim, hoje);

  if (fonte.tipo === "sem-dados") {
    return <Vazio />;
  }

  let linhas: LinhaClima[];
  let aviso: string[];
  let tipoChuva: TipoChuva;

  if (fonte.tipo === "previsao") {
    let dias;
    try {
      dias = await buscarPrevisao(
        viagem.latitude,
        viagem.longitude,
        viagem.fuso_horario,
        fonte.inicio,
        fonte.fim
      );
    } catch {
      return <Erro mensagem="Não foi possível carregar a previsão do tempo agora." />;
    }
    tipoChuva = "chance";
    aviso = ["Previsão do tempo para as datas da viagem."];
    linhas = [
      ...fonte.diasSemDado.map((data) => linhaVazia(data)),
      ...dias.map((dia) => ({
        data: dia.data,
        rotulo: formatarDiaMes(dia.data),
        maxima: dia.maxima,
        minima: dia.minima,
        chuva: dia.chanceChuva,
      })),
    ];
  } else {
    let dias;
    try {
      dias = await buscarHistorico(
        viagem.latitude,
        viagem.longitude,
        viagem.fuso_horario,
        fonte.inicio,
        fonte.fim
      );
    } catch {
      return <Erro mensagem="Não foi possível carregar o clima do ano passado agora." />;
    }
    const porData = new Map(dias.map((dia) => [dia.data, dia]));
    tipoChuva = "milimetros";
    aviso = [
      `Como foi o clima nessas datas no ano passado (${formatarData(fonte.inicio)} a ${formatarData(fonte.fim)}). Não é previsão.`,
    ];
    if (fonte.previsaoAPartirDe) {
      aviso.push(
        `A previsão aparece quando faltarem 15 dias ou menos para o último dia da viagem (a partir de ${formatarData(fonte.previsaoAPartirDe)}).`
      );
    }
    if (fonte.ajustadoDe29Fev) {
      aviso.push("Para 29/02, usamos o dado de 28/02 do ano passado.");
    }
    // Cada dia da viagem recebe o dado do mesmo dia um ano antes.
    linhas = fonte.dias.map(({ dataViagem, dataHistorico }) => {
      const dia = porData.get(dataHistorico);
      return {
        data: dataViagem,
        rotulo: formatarDiaMes(dataViagem),
        maxima: dia?.maxima ?? null,
        minima: dia?.minima ?? null,
        chuva: dia?.chuvaMm ?? null,
      };
    });
  }

  const semNenhumDado = linhas.every(
    (l) => l.maxima === null && l.minima === null && l.chuva === null
  );
  if (semNenhumDado) return <Vazio />;

  return (
    <section aria-labelledby="titulo-clima" className="space-y-3">
      <h2 id="titulo-clima" className="text-lg font-bold text-slate-900">
        Clima
      </h2>
      <div
        className={`rounded-xl border px-4 py-3 text-sm ${
          fonte.tipo === "previsao"
            ? "border-blue-200 bg-blue-50 text-blue-900"
            : "border-amber-200 bg-amber-50 text-amber-900"
        }`}
      >
        {aviso.map((texto) => (
          <p key={texto}>{texto}</p>
        ))}
      </div>
      <GraficoTemperatura linhas={linhas} />
      <GraficoChuva linhas={linhas} tipo={tipoChuva} />
      <TabelaClima linhas={linhas} tipo={tipoChuva} />
    </section>
  );
}

function linhaVazia(data: string): LinhaClima {
  return { data, rotulo: formatarDiaMes(data), maxima: null, minima: null, chuva: null };
}

function Erro({ mensagem }: { mensagem: string }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-slate-900">Clima</h2>
      <TentarNovamente mensagem={mensagem} />
    </section>
  );
}

function Vazio() {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-slate-900">Clima</h2>
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-600">
        Sem dados de clima para essas datas.
      </p>
    </section>
  );
}
