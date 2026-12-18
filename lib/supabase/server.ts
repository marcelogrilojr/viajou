import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./env";

/**
 * Cria um cliente Supabase para Server Components e Server Actions usando cookies da requisição.
 */
export async function createClient() {
  const cookieStore = await cookies();
  // O Supabase confere a validade da sessão com a hora atual. Com Partial Prefetching, cookies()
  // pode responder já na pré-renderização; io() garante que essa leitura de hora fique para a requisição.
  await io();
  const { url, publishableKey } = getSupabaseEnv();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components não podem gravar cookies durante a renderização; o proxy.ts atualiza a sessão.
        }
      },
    },
  });
}
