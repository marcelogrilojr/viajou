import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type PerfilUsuario = {
  id: string;
  username: string;
};

/**
 * Confere a sessão autenticada no servidor e carrega o perfil do usuário logado.
 * Redireciona para /login caso não exista usuário autenticado.
 */
export async function requireAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: perfil, error: perfilError } = await supabase
    .from("perfis")
    .select("id, username")
    .eq("user_id", user.id)
    .maybeSingle<PerfilUsuario>();

  return {
    supabase,
    user,
    perfil: perfil ?? null,
    perfilError: perfilError ? "Não foi possível carregar seu perfil agora." : null,
  };
}
