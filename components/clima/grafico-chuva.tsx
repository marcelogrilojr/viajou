"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CORES_CLIMA, formatarChuva, type LinhaClima, type TipoChuva } from "./tipos";

/**
 * Previsão: "Vai chover em cada dia?" (chance em %, eixo 0–100).
 * Histórico: "Choveu muito nesses dias no ano passado?" (mm). O histórico não tem chance de chuva.
 * Uma série só: sem legenda (regra 05).
 */
export function GraficoChuva({ linhas, tipo }: { linhas: LinhaClima[]; tipo: TipoChuva }) {
  const titulo =
    tipo === "chance" ? "Chance de chuva por dia (%)" : "Chuva por dia no ano passado (mm)";

  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-4">
      <figcaption className="mb-2 text-sm font-semibold text-slate-900">{titulo}</figcaption>
      <ResponsiveContainer width="100%" height={200} initialDimension={{ width: 320, height: 200 }}>
        <BarChart data={linhas} margin={{ top: 8, right: 12, bottom: 0, left: -16 }} barCategoryGap="25%">
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="rotulo" tick={{ fill: "#475569", fontSize: 12 }} tickLine={false} axisLine={{ stroke: "#cbd5e1" }} />
          <YAxis
            unit={tipo === "chance" ? "%" : ""}
            domain={tipo === "chance" ? [0, 100] : [0, "auto"]}
            tick={{ fill: "#475569", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            formatter={(valor) => formatarChuva(typeof valor === "number" ? valor : null, tipo)}
            labelFormatter={(rotulo) => `Dia ${rotulo}`}
            cursor={{ fill: "#f1f5f9" }}
            contentStyle={{ borderRadius: 12, borderColor: "#cbd5e1", fontSize: 13 }}
          />
          <Bar
            dataKey="chuva"
            name={tipo === "chance" ? "Chance de chuva" : "Chuva"}
            fill={CORES_CLIMA.chuva}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}
