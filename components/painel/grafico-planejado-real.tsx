"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatarReais } from "@/lib/dinheiro";
import type { LinhaCategoria } from "@/lib/painel/calculos";
import { CORES_PAINEL } from "./cores";
import { reaisNoEixo } from "./formatos";

/**
 * "Em quais categorias eu estou gastando mais (ou menos) do que planejei?" (spec 003)
 * Comparar categorias → barras agrupadas; um eixo Y só, em R$ (regra 05).
 */
export function GraficoPlanejadoReal({ linhas }: { linhas: LinhaCategoria[] }) {
  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-4">
      <figcaption className="mb-2 text-sm font-semibold text-slate-900">
        Planejado x real por categoria (R$)
      </figcaption>
      <ResponsiveContainer width="100%" height={260} initialDimension={{ width: 320, height: 260 }}>
        <BarChart data={linhas} margin={{ top: 8, right: 8, bottom: 0, left: 4 }} barGap={2}>
          <CartesianGrid stroke={CORES_PAINEL.grade} vertical={false} />
          <XAxis
            dataKey="nome"
            tick={{ fill: "#475569", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#cbd5e1" }}
            interval={0}
          />
          <YAxis
            tickFormatter={reaisNoEixo}
            tick={{ fill: "#475569", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={64}
          />
          <Tooltip
            formatter={(valor) => formatarReais(typeof valor === "number" ? valor : 0)}
            cursor={{ fill: "#f1f5f9" }}
            contentStyle={{ borderRadius: 12, borderColor: "#cbd5e1", fontSize: 13 }}
          />
          <Legend wrapperStyle={{ fontSize: 13, color: "#334155" }} />
          <Bar
            dataKey="planejado"
            name="Planejado"
            fill={CORES_PAINEL.planejado}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            dataKey="real"
            name="Real"
            fill={CORES_PAINEL.real}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}
