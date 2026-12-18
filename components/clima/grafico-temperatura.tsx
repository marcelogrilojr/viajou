"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CORES_CLIMA, formatarTemperatura, type LinhaClima } from "./tipos";

/**
 * "Vai fazer frio ou calor em cada dia?" (spec 002): tempo no eixo X → linha.
 * Um eixo Y só (°C); a chuva fica em outro gráfico (regra 05).
 */
export function GraficoTemperatura({ linhas }: { linhas: LinhaClima[] }) {
  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-4">
      <figcaption className="mb-2 text-sm font-semibold text-slate-900">
        Temperatura por dia (°C)
      </figcaption>
      <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 320, height: 240 }}>
        <LineChart data={linhas} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="rotulo" tick={{ fill: "#475569", fontSize: 12 }} tickLine={false} axisLine={{ stroke: "#cbd5e1" }} />
          <YAxis
            unit="°"
            tick={{ fill: "#475569", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            domain={["auto", "auto"]}
          />
          <Tooltip
            formatter={(valor) => formatarTemperatura(typeof valor === "number" ? valor : null)}
            labelFormatter={(rotulo) => `Dia ${rotulo}`}
            contentStyle={{ borderRadius: 12, borderColor: "#cbd5e1", fontSize: 13 }}
          />
          <Legend wrapperStyle={{ fontSize: 13, color: "#334155" }} />
          <Line
            type="monotone"
            dataKey="maxima"
            name="Máxima"
            stroke={CORES_CLIMA.maxima}
            strokeWidth={2}
            dot={{ r: 4, strokeWidth: 2, fill: "#ffffff" }}
            activeDot={{ r: 6 }}
            connectNulls={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="minima"
            name="Mínima"
            stroke={CORES_CLIMA.minima}
            strokeWidth={2}
            dot={{ r: 4, strokeWidth: 2, fill: "#ffffff" }}
            activeDot={{ r: 6 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}
