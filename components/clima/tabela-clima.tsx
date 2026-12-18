import { formatarData } from "@/lib/datas";
import { formatarChuva, formatarTemperatura, type LinhaClima, type TipoChuva } from "./tipos";

/** Valores dos gráficos também em texto (regra 05). */
export function TabelaClima({ linhas, tipo }: { linhas: LinhaClima[]; tipo: TipoChuva }) {
  return (
    <details className="rounded-2xl border border-slate-200 bg-white">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-semibold text-blue-700">
        Ver como tabela
      </summary>
      <div className="overflow-x-auto px-4 pb-4">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-500">
            <tr>
              <th scope="col" className="py-2 pr-3 font-medium">Dia</th>
              <th scope="col" className="py-2 pr-3 font-medium">Máxima</th>
              <th scope="col" className="py-2 pr-3 font-medium">Mínima</th>
              <th scope="col" className="py-2 font-medium">
                {tipo === "chance" ? "Chance de chuva" : "Chuva"}
              </th>
            </tr>
          </thead>
          <tbody className="text-slate-800">
            {linhas.map((linha) => (
              <tr key={linha.data} className="border-t border-slate-100">
                <td className="py-2 pr-3">{formatarData(linha.data)}</td>
                <td className="py-2 pr-3">{formatarTemperatura(linha.maxima)}</td>
                <td className="py-2 pr-3">{formatarTemperatura(linha.minima)}</td>
                <td className="py-2">{formatarChuva(linha.chuva, tipo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
