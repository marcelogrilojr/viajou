"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthActionState = {
  error?: string;
  fields?: {
    username?: string;
    email?: string;
  };
};

function validarUsername(rawUsername: string): string | null {
  if (!rawUsername) {
    return "Informe um username.";
  }
  if (/\s/.test(rawUsername)) {
    return "O username não pode conter espaços.";
  }
  return null;
}

function traduzirErroCadastro(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("already registered") || lower.includes("already exists")) {
    return "Este e-mail já está cadastrado. Tente entrar na sua conta.";
  }
  if (lower.includes("invalid") && lower.includes("email")) {
    return "Informe um endereço de e-mail válido.";
  }
  if (lower.includes("password")) {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }
  return "Não foi possível concluir seu cadastro agora. Tente novamente.";
}

/**
 * Cria conta no Supabase Auth (e-mail e senha) e registra o username único e definitivo em perfis.
 */
export async function cadastroAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const username = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const usernameError = validarUsername(username);
  if (usernameError) {
    return { error: usernameError, fields: { username, email } };
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      error: "Informe um endereço de e-mail válido.",
      fields: { username, email },
    };
  }

  if (password.length < 6) {
    return {
      error: "A senha precisa ter pelo menos 6 caracteres.",
      fields: { username, email },
    };
  }

  const supabase = await createClient();

  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (signUpError) {
    const isAlreadyRegistered =
      signUpError.code === "user_already_exists" ||
      signUpError.message.toLowerCase().includes("already registered");

    if (isAlreadyRegistered) {
      // Se a conta acabou de ser criada na tentativa anterior e faltou só o perfil, permite concluir o username.
      const {
        data: { user: existingSessionUser },
      } = await supabase.auth.getUser();

      if (
        existingSessionUser &&
        existingSessionUser.email?.toLowerCase() === email.toLowerCase()
      ) {
        const { data: existingProfile } = await supabase
          .from("perfis")
          .select("id")
          .eq("user_id", existingSessionUser.id)
          .maybeSingle();

        if (!existingProfile) {
          const { error: retryPerfilError } = await supabase
            .from("perfis")
            .insert({ username });

          if (!retryPerfilError) {
            revalidatePath("/", "layout");
            redirect("/");
          }

          if (retryPerfilError.code === "23505") {
            return {
              error: "Este username já está em uso. Escolha outro.",
              fields: { username, email },
            };
          }
        }
      }
    }

    return {
      error: traduzirErroCadastro(signUpError.message),
      fields: { username, email },
    };
  }

  if (!signUpData.user || !signUpData.session) {
    return {
      error:
        "Conta criada, mas a sessão não foi iniciada automaticamente. Verifique a configuração de confirmação de e-mail no Supabase.",
      fields: { username, email },
    };
  }

  const { error: perfilError } = await supabase
    .from("perfis")
    .insert({ username });

  if (perfilError) {
    if (perfilError.code === "23505") {
      return {
        error: "Este username já está em uso. Escolha outro para concluir.",
        fields: { username, email },
      };
    }

    return {
      error: "Conta criada, mas não foi possível salvar o username agora.",
      fields: { username, email },
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

/**
 * Conclui o cadastro do username caso uma conta autenticada ainda não possua linha em perfis.
 */
export async function completarPerfilAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const username = String(formData.get("username") ?? "").trim();
  const usernameError = validarUsername(username);
  if (usernameError) {
    return { error: usernameError, fields: { username } };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase.from("perfis").insert({ username });

  if (error) {
    if (error.code === "23505") {
      return {
        error: "Este username já está em uso. Escolha outro.",
        fields: { username },
      };
    }

    return {
      error: "Não foi possível salvar seu username agora. Tente novamente.",
      fields: { username },
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

/**
 * Autentica a usuária com e-mail e senha no Supabase Auth.
 */
export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return {
      error: "Informe seu e-mail e sua senha.",
      fields: { email },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    const isInvalidCredentials =
      error.code === "invalid_credentials" ||
      error.message.toLowerCase().includes("invalid login credentials");

    return {
      error: isInvalidCredentials
        ? "E-mail ou senha inválidos."
        : "Não foi possível entrar agora. Tente novamente em instantes.",
      fields: { email },
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

/**
 * Encerra a sessão no Supabase Auth e redireciona para a tela de login.
 */
export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
