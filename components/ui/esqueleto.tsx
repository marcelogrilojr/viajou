/** Esqueleto de carregamento (regra 05: estado "carregando"). */
export function Esqueleto({
  rotulo,
  blocos = [24],
}: {
  rotulo: string;
  /** Altura de cada bloco, em unidades do Tailwind (ex.: 24 = h-24). */
  blocos?: number[];
}) {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-3">
      <span className="sr-only">{rotulo}</span>
      {blocos.map((altura, i) => (
        <div
          key={i}
          className="animate-pulse rounded-2xl bg-slate-200"
          style={{ height: `${altura * 0.25}rem` }}
        />
      ))}
    </div>
  );
}
