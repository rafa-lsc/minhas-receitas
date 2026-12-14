import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { getSupabaseEnv } from "./env";

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();
  const { url, anonKey } = getSupabaseEnv();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component read-only context; middleware handles refresh
        }
      },
    },
  });
}

/**
 * Reutiliza o user.id já verificado pelo middleware via `supabase.auth.getUser()`,
 * evitando um segundo round-trip HTTPS ao Supabase Auth na mesma requisição.
 */
export async function getServerUserId(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>
): Promise<string | null> {
  const headerStore = await headers();
  const verifiedUserId = headerStore.get("x-auth-user-id");
  if (verifiedUserId) {
    return verifiedUserId;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}
