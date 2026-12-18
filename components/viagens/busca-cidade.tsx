"use client";

import { useEffect, useId, useState } from "react";
import type { CidadeEncontrada } from "@/lib/viagens/tipos";

const MINIMO_CARACTERES = 2;
const PAUSA_MS = 400;

type EstadoBusca =
  | { tipo: "dica" }
  | { tipo: "buscando" }
  | { tipo: "nenhum" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "resultados"; cidades: CidadeEncontrada[] };

export function rotuloCidade(cidade: {
  nome: string;
  regiao: string | null;
  pais: string;
}) {
  return [cidade.nome, cidade.regiao, cidade.pais].filter(Boolean).join(" · ");
}

/**
 * Busca de cidades (RN-02): só com 2 ou mais letras e depois de 400 ms sem digitar.
 * Chama /api/cidades (nosso servidor), nunca a Open-Meteo direto (regra 04).
 */
export function BuscaCidade({
  escolhida,
  aoEscolher,
}: {
  escolhida: { nome: string; regiao: string | null; pais: string } | null;
  aoEscolher: (cidade: CidadeEncontrada | null) => void;
}) {
  const idCampo = useId();
  const [termo, setTermo] = useState(escolhida ? rotuloCidade(escolhida) : "");
  const [editando, setEditando] = useState(!escolhida);
  const [estado, setEstado] = useState<EstadoBusca>({ tipo: "dica" });

  const texto = termo.trim();
  const curto = texto.length < MINIMO_CARACTERES;
  // Com menos de 2 letras, a dica vem direto do texto, sem buscar.
  const exibido: EstadoBusca = curto ? { tipo: "dica" } : estado;

  useEffect(() => {
    if (!editando || curto) return;

    const controle = new AbortController();
    const espera = setTimeout(async () => {
      setEstado({ tipo: "buscando" });
      try {
        const resposta = await fetch(
          `/api/cidades?q=${encodeURIComponent(texto)}`,
          { signal: controle.signal }
        );
        if (resposta.status === 401) {
          setEstado({
            tipo: "erro",
            mensagem: "Sua sessão expirou. Entre de novo para buscar cidades.",
          });
          return;
        }
        const corpo = (await resposta.json()) as {
          cidades?: CidadeEncontrada[];
          erro?: string;
        };
        if (!resposta.ok || !corpo.cidades) {
          setEstado({
            tipo: "erro",
            mensagem:
              corpo.erro ??
              "Não foi possível buscar cidades agora. Tente novamente em instantes.",
          });
          return;
        }
        setEstado(
          corpo.cidades.length === 0
            ? { tipo: "nenhum" }
            : { tipo: "resultados", cidades: corpo.cidades }
        );
      } catch (erro) {
        if ((erro as Error).name === "AbortError") return;
        setEstado({
          tipo: "erro",
          mensagem: "Não foi possível buscar cidades agora. Tente novamente em instantes.",
        });
      }
    }, PAUSA_MS);

    // Nova tecla antes da pausa: cancela a espera e a busca anterior.
    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [texto, curto, editando]);

  function escolher(cidade: CidadeEncontrada) {
    setTermo(rotuloCidade(cidade));
    setEditando(false);
    aoEscolher(cidade);
  }

  function digitar(valor: string) {
    setTermo(valor);
    if (valor.trim().length < MINIMO_CARACTERES) setEstado({ tipo: "dica" });
    if (!editando) {
      setEditando(true);
      aoEscolher(null); // Mudou o texto: o destino escolhido deixa de valer (RN-03).
    }
  }

  return (
    <div>
      <label htmlFor={idCampo} className="mb-1.5 block text-sm font-medium text-slate-800">
        Destino
      </label>
      <input
        id={idCampo}
        type="search"
        autoComplete="off"
        value={termo}
        onChange={(evento) => digitar(evento.target.value)}
        placeholder="Digite a cidade (ex.: Buenos Aires)"
        aria-describedby={`${idCampo}-estado`}
        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
      />

      <div id={`${idCampo}-estado`} aria-live="polite" className="mt-1.5">
        {!editando ? (
          <p className="text-xs text-green-700">Destino escolhido.</p>
        ) : exibido.tipo === "dica" ? (
          <p className="text-xs text-slate-500">Digite pelo menos 2 letras.</p>
        ) : exibido.tipo === "buscando" ? (
          <p className="text-xs text-slate-500">Buscando cidades...</p>
        ) : exibido.tipo === "nenhum" ? (
          <p className="text-xs text-slate-600">
            Nenhuma cidade encontrada. Confira o nome ou digite mais letras.
          </p>
        ) : exibido.tipo === "erro" ? (
          <p role="alert" className="text-xs font-medium text-red-700">
            {exibido.mensagem}
          </p>
        ) : (
          <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {exibido.cidades.map((cidade) => (
              <li key={`${cidade.latitude},${cidade.longitude}`}>
                <button
                  type="button"
                  onClick={() => escolher(cidade)}
                  className="flex min-h-11 w-full cursor-pointer items-center px-3.5 text-left text-sm text-slate-800 hover:bg-blue-50 focus:bg-blue-50 focus:outline-none"
                >
                  {rotuloCidade(cidade)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-1 text-xs text-slate-400">
        Busca de cidades: Open-Meteo · dados de GeoNames
      </p>
    </div>
  );
}
