import { NextResponse, type NextRequest } from "next/server";
import { buscarCidades } from "@/lib/apis/open-meteo-geocoding";
import { sugerirMoeda } from "@/lib/moedas";
import { createClient } from "@/lib/supabase/server";

const MINIMO_CARACTERES = 2;
const MAXIMO_CARACTERES = 100;

/**
 * Busca de cidades para o formulário de viagem (spec 002, T2).
 * O navegador chama esta rota; só o servidor fala com a Open-Meteo (regra 04).
 */
export async function GET(request: NextRequest) {
  // Confere a sessão no servidor, além do proxy (regra 03).
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ erro: "Sessão expirada." }, { status: 401 });
  }

  const termo = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (termo.length < MINIMO_CARACTERES || termo.length > MAXIMO_CARACTERES) {
    return NextResponse.json({ cidades: [] });
  }

  try {
    const cidades = await buscarCidades(termo);
    return NextResponse.json({
      cidades: cidades.map((cidade) => ({
        ...cidade,
        moedaSugerida: sugerirMoeda(cidade.codigoPais),
      })),
    });
  } catch {
    return NextResponse.json(
      { erro: "Não foi possível buscar cidades agora. Tente novamente em instantes." },
      { status: 502 }
    );
  }
}
