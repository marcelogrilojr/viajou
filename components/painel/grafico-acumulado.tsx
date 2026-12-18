"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatarDiaMes } from "@/lib/datas";
import { formatarReais } from "@/lib/dinheiro";
import type { PontoAcumulado } from "@/lib/painel/calculos";
import { CORES_PAINEL } from "./cores";
import { reaisNoEixo } from "./formatos";

/**
 * "Em que ritmo o dinheiro está saindo, e quanto falta para chegar no limite?" (spec 003)
 * Tempo no eixo X → linha (real, laranja) + linha de referência do orçamento (planejado, azul).
 * Um eixo Y só, em R$; a linha do orçamento tem rótulo escrito, então não há legenda.
 */
export function GraficoAcumulado({
  pontos,
  orcamento,
}: {
  pontos: PontoAcumulado[];
  orcamento: number;
}) {
  const dados = pontos.map((p) => ({ ...p, rotulo: formatarDiaMes(p.data) }));
  const maximo = Math.max(orcamento, ...pontos.map((p) => p.acumulado));

  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-4">
      <figcaption className="mb-2 text-sm font-semibold text-slate-900">
        Gasto acumulado x orçamento (R$)
      </figcaption>
      <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 320, height: 240 }}>
        <LineChart data={dados} margin={{ top: 20, right: 12, bottom: 0, left: 4 }}>
          <CartesianGrid stroke={CORES_PAINEL.grade} vertical={false} />
          <XAxis
            dataKey="rotulo"
            tick={{ fill: "#475569", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            tickFormatter={reaisNoEixo}
            tick={{ fill: "#475569", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={64}
            domain={[0, Math.ceil(maximo * 1.1)]}
          />
          <Tooltip
            formatter={(valor) => [formatarReais(typeof valor === "number" ? valor : 0), "Acumulado"]}
            contentStyle={{ borderRadius: 12, borderColor: "#cbd5e1", fontSize: 13 }}
          />
          <ReferenceLine
            y={orcamento}
            stroke={CORES_PAINEL.planejado}
            strokeDasharray="6 4"
            strokeWidth={2}
            label={{
              value: `Orçamento ${formatarReais(orcamento)}`,
              position: "insideTopLeft",
              fill: "#1e3a8a",
              fontSize: 12,
            }}
          />
          <Line
            type="monotone"
            dataKey="acumulado"
            name="Acumulado"
            stroke={CORES_PAINEL.real}
            strokeWidth={2}
            dot={{ r: 4, strokeWidth: 2, fill: "#ffffff" }}
            activeDot={{ r: 6 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}
