import { Suspense } from "react";
import { LogoutButton } from "@/components/auth/logout-button";
import { CompletarPerfilForm } from "@/components/auth/completar-perfil-form";
import { TentarNovamente } from "@/components/ui/tentar-novamente";
import { ListaViagens } from "@/components/viagens/lista-viagens";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { listarViagens } from "@/lib/viagens/consultas";

/**
 * Área privada inicial. O cabeçalho é estático; tudo o que lê a sessão fica dentro do <Suspense>
 * (com cacheComponents, ler cookies fora de um Suspense é erro de build).
 */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <p className="text-sm font-semibold tracking-wide text-blue-700 uppercase">
        Viajou!
      </p>
      <Suspense fallback={<AreaPrivadaCarregando />}>
        <AreaPrivada />
      </Suspense>
    </main>
  );
}

async function AreaPrivada() {
  // Segunda camada de proteção (RN-04): confere o usuário no servidor, além do proxy.ts.
  const { user, perfil, perfilError } = await requireAuthenticatedUser();

  if (perfilError) {
    return (
      <>
        <Cabecalho username={null} />
        <TentarNovamente mensagem={perfilError} />
      </>
    );
  }

  if (!perfil) {
    return (
      <>
        <Cabecalho username={null} />
        <CompletarPerfilForm />
      </>
    );
  }

  const resultado = await listarViagens(user.id);

  return (
    <>
      <Cabecalho username={perfil.username} />
      {resultado.ok ? (
        <ListaViagens viagens={resultado.viagens} />
      ) : (
        <TentarNovamente mensagem="Não foi possível carregar as suas viagens agora." />
      )}
    </>
  );
}

function Cabecalho({ username }: { username: string | null }) {
  return (
    <header className="mb-6 flex items-center justify-between gap-3">
      <h1 className="text-xl font-bold text-slate-900">
        {username ? `Olá, @${username}` : "Olá!"}
      </h1>
      <LogoutButton />
    </header>
  );
}

function AreaPrivadaCarregando() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Carregando as suas viagens...</span>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="h-7 w-40 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-11 w-20 animate-pulse rounded-xl bg-slate-200" />
      </div>
      <div className="space-y-3">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    </div>
  );
}
