/** "Ver como tabela": os mesmos números de um gráfico, em texto (regra 05, RN-19). */
export function TabelaPainel({
  legenda,
  colunas,
  linhas,
}: {
  legenda: string;
  colunas: string[];
  linhas: string[][];
}) {
  return (
    <details className="rounded-2xl border border-slate-200 bg-white">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-semibold text-blue-700">
        Ver como tabela
      </summary>
      <div className="overflow-x-auto px-4 pb-4">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{legenda}</caption>
          <thead className="text-slate-500">
            <tr>
              {colunas.map((coluna) => (
                <th key={coluna} scope="col" className="py-2 pr-3 font-medium">
                  {coluna}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-slate-800">
            {linhas.map((linha, i) => (
              <tr key={i} className="border-t border-slate-100">
                {linha.map((celula, j) => (
                  <td key={j} className="py-2 pr-3">
                    {celula}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
