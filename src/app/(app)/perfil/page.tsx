import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ThemeSelector } from "@/components/theme-selector";
import { SignOutButton } from "@/components/sign-out-button";

export default async function ProfilePage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("id", user.id)
        .single()
    : { data: null };

  const displayName =
    profile?.display_name || user?.email?.split("@")[0] || "Cozinheiro";

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          Perfil & Preferências
        </h1>
      </header>

      <section className="bg-surface border border-border-subtle rounded-2xl p-5 flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-blue/15 text-slate-blue font-display text-2xl font-semibold flex items-center justify-center shrink-0">
          {displayName.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold text-ink truncate">
            {displayName}
          </p>
          <p className="text-sm text-ink-muted truncate">{user?.email}</p>
        </div>
      </section>

      <section className="bg-surface border border-border-subtle rounded-2xl p-5 space-y-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">Aparência</h2>
          <p className="text-xs text-ink-muted">
            Por padrão o app acompanha o tema do seu celular.
          </p>
        </div>
        <ThemeSelector />
      </section>

      <section className="bg-surface border border-border-subtle rounded-2xl p-5">
        <SignOutButton />
      </section>
    </div>
  );
}
