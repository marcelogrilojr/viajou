// Números do painel da viagem (spec 003, RN-03, RN-04, RN-16 a RN-18). Regra pura.
// As somas são feitas em centavos inteiros para não acumular erro de vírgula flutuante.
import { CATEGORIAS, NOMES_CATEGORIAS, type Categoria } from "@/lib/gastos/categorias";

type GastoParaPainel = { categoria: Categoria; data_gasto: string; valor_brl: number };
type PlanejadoParaPainel = { categoria: Categoria; valor_planejado_brl: number };

const emCentavos = (valor: number) => Math.round(valor * 100);
const emReais = (centavos: number) => centavos / 100;

export type Cartoes = {
  orcamento: number;
  totalGasto: number;
  /** orçamento − total; negativo quando passou (RN-16). */
  restante: number;
  passouDoOrcamento: boolean;
};

export type AvisoSoma = { soma: number; total: number; excesso: number };

export type AlertaCategoria = {
  categoria: Categoria;
  nome: string;
  planejado: number;
  real: number;
  excesso: number;
};

export type LinhaCategoria = {
  categoria: Categoria;
  nome: string;
  planejado: number;
  real: number;
};

export type PontoAcumulado = { data: string; doDia: number; acumulado: number };

export type Painel = {
  cartoes: Cartoes;
  somaPlanejado: number;
  avisoSoma: AvisoSoma | null;
  alertas: AlertaCategoria[];
  porCategoria: LinhaCategoria[];
  acumulado: PontoAcumulado[];
  temGastos: boolean;
  temPlanejado: boolean;
};

/** RN-03: aviso (não bloqueia) quando a soma das categorias passa do orçamento total. */
export function avisoDeSoma(somaPlanejado: number, orcamentoTotal: number): AvisoSoma | null {
  const soma = emCentavos(somaPlanejado);
  const total = emCentavos(orcamentoTotal);
  return soma > total
    ? { soma: emReais(soma), total: emReais(total), excesso: emReais(soma - total) }
    : null;
}

export function calcularPainel(
  orcamentoTotal: number,
  planejados: PlanejadoParaPainel[],
  gastos: GastoParaPainel[]
): Painel {
  // RN-04: categoria sem linha conta como R$ 0,00 planejado.
  const planejadoCentavos = new Map<Categoria, number>();
  for (const p of planejados) planejadoCentavos.set(p.categoria, emCentavos(p.valor_planejado_brl));

  const realCentavos = new Map<Categoria, number>();
  const porDia = new Map<string, number>();
  for (const g of gastos) {
    const centavos = emCentavos(g.valor_brl);
    realCentavos.set(g.categoria, (realCentavos.get(g.categoria) ?? 0) + centavos);
    porDia.set(g.data_gasto, (porDia.get(g.data_gasto) ?? 0) + centavos);
  }

  const porCategoria: LinhaCategoria[] = CATEGORIAS.map((categoria) => ({
    categoria,
    nome: NOMES_CATEGORIAS[categoria],
    planejado: emReais(planejadoCentavos.get(categoria) ?? 0),
    real: emReais(realCentavos.get(categoria) ?? 0),
  }));

  // RN-18 + RN-04 (pergunta 3: c): alerta só onde o planejado é maior que zero.
  const alertas: AlertaCategoria[] = CATEGORIAS.flatMap((categoria) => {
    const planejado = planejadoCentavos.get(categoria) ?? 0;
    const real = realCentavos.get(categoria) ?? 0;
    if (planejado <= 0 || real <= planejado) return [];
    return [
      {
        categoria,
        nome: NOMES_CATEGORIAS[categoria],
        planejado: emReais(planejado),
        real: emReais(real),
        excesso: emReais(real - planejado),
      },
    ];
  });

  let acumuladoCentavos = 0;
  const acumulado: PontoAcumulado[] = [...porDia.keys()].sort().map((data) => {
    const doDia = porDia.get(data) ?? 0;
    acumuladoCentavos += doDia;
    return { data, doDia: emReais(doDia), acumulado: emReais(acumuladoCentavos) };
  });

  const totalCentavos = acumuladoCentavos;
  const orcamentoCentavos = emCentavos(orcamentoTotal);
  const somaPlanejadoCentavos = [...planejadoCentavos.values()].reduce((a, b) => a + b, 0);

  return {
    cartoes: {
      orcamento: emReais(orcamentoCentavos),
      totalGasto: emReais(totalCentavos),
      restante: emReais(orcamentoCentavos - totalCentavos),
      passouDoOrcamento: totalCentavos > orcamentoCentavos,
    },
    somaPlanejado: emReais(somaPlanejadoCentavos),
    avisoSoma: avisoDeSoma(emReais(somaPlanejadoCentavos), orcamentoTotal),
    alertas,
    porCategoria,
    acumulado,
    temGastos: gastos.length > 0,
    temPlanejado: somaPlanejadoCentavos > 0,
  };
}
