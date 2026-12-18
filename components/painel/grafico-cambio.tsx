"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatarData, formatarDiaMes } from "@/lib/datas";
import { formatarCotacao } from "@/lib/dinheiro";
import { CORES_PAINEL } from "./cores";
import { taxaNoEixo } from "./formatos";

/**
 * "A moeda do destino ficou mais cara ou mais barata em reais nos últimos 3 meses?" (spec 003)
 * Tempo no eixo X → linha; uma série, sem legenda; eixo Y em R$ com 4 casas (RN-10A).
 */
export function GraficoCambio({
  moeda,
  serie,
}: {
  moeda: string;
  serie: { data: string; taxa: number }[];
}) {
  const dados = serie.map((p) => ({ ...p, rotulo: formatarDiaMes(p.data) }));
  const taxas = serie.map((p) => p.taxa);
  const menor = Math.min(...taxas);
  const maior = Math.max(...taxas);
  const folga = (maior - menor) * 0.1 || maior * 0.01;

  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-4">
      <figcaption className="mb-2 text-sm font-semibold text-slate-900">
        Câmbio dos últimos 90 dias: R$ por 1 {moeda}
      </figcaption>
      <ResponsiveContainer width="100%" height={220} initialDimension={{ width: 320, height: 220 }}>
        <LineChart data={dados} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
          <CartesianGrid stroke={CORES_PAINEL.grade} vertical={false} />
          <XAxis
            dataKey="rotulo"
            tick={{ fill: "#475569", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#cbd5e1" }}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={taxaNoEixo}
            tick={{ fill: "#475569", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickCount={4}
            domain={[menor - folga, maior + folga]}
          />
          <Tooltip
            formatter={(valor) => [
              formatarCotacao(moeda, typeof valor === "number" ? valor : 0),
              "Cotação",
            ]}
            labelFormatter={(_rotulo, itens) => {
              const data = itens?.[0]?.payload?.data as string | undefined;
              return data ? formatarData(data) : "";
            }}
            contentStyle={{ borderRadius: 12, borderColor: "#cbd5e1", fontSize: 13 }}
          />
          <Line
            type="monotone"
            dataKey="taxa"
            name="Cotação"
            stroke={CORES_PAINEL.cambio}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}
