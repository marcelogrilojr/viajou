/** Créditos das fontes de dados usadas na página (spec 002, RN-23; spec 003, RN-27). */
export function CreditosFontes({
  clima = true,
  feriados,
  cambio = false,
}: {
  clima?: boolean;
  feriados: boolean;
  cambio?: boolean;
}) {
  const partes: React.ReactNode[] = [];
  if (clima) {
    partes.push(
      <span key="clima">
        Dados de clima: <Fonte href="https://open-meteo.com/">Open-Meteo.com</Fonte> (CC BY 4.0)
      </span>
    );
  }
  if (feriados) {
    partes.push(
      <span key="feriados">
        Feriados: <Fonte href="https://brasilapi.com.br/">BrasilAPI</Fonte>
      </span>
    );
  }
  if (cambio) {
    partes.push(
      <span key="cambio">
        Câmbio: <Fonte href="https://frankfurter.dev/">Frankfurter (frankfurter.dev)</Fonte>
      </span>
    );
  }
  if (partes.length === 0) return null;

  return (
    <footer className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">
      <p>
        {partes.flatMap((parte, i) => (i === 0 ? [parte] : [<span key={`sep-${i}`}> · </span>, parte]))}
      </p>
    </footer>
  );
}

function Fonte({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
      {children}
    </a>
  );
}
