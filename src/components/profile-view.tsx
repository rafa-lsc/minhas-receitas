"use client";

import { useQuery } from "@tanstack/react-query";
import { ThemeSelector } from "@/components/theme-selector";
import { SignOutButton } from "@/components/sign-out-button";
import { profileQueryOptions } from "@/lib/queries/app-queries";

export function ProfileView() {
  const { data: profile, isPending } = useQuery(profileQueryOptions());
  const displayName = profile?.displayName ?? "Cozinheiro";

  return (
    <div className="md:max-w-2xl md:mx-auto md:px-6 md:pt-6 space-y-5">
      <header className="bg-hero-gradient px-5 py-6 md:rounded-[24px] space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Perfil & Preferências
        </h1>
        <p className="text-xs sm:text-sm text-white/85">
          Gerencie sua conta e a aparência do aplicativo.
        </p>
      </header>

      <div className="px-5 md:px-0 space-y-5">
        <section className="bg-surface border border-border-subtle rounded-2xl p-5 flex items-center gap-4">
          {isPending && !profile ? (
            <>
              <div className="w-14 h-14 rounded-2xl bg-tint animate-pulse shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-5 w-40 rounded-lg bg-tint animate-pulse" />
                <div className="h-4 w-52 rounded-lg bg-tint/70 animate-pulse" />
              </div>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-2xl bg-tint text-brand text-2xl font-bold flex items-center justify-center shrink-0">
                {displayName.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold tracking-tight text-ink truncate">
                  {displayName}
                </p>
                <p className="text-sm text-ink-muted truncate">
                  {profile?.email ?? ""}
                </p>
              </div>
            </>
          )}
        </section>

        <section className="bg-surface border border-border-subtle rounded-2xl p-5 space-y-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink">
              Aparência
            </h2>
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
    </div>
  );
}
