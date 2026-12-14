"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Users, Utensils, LogIn, CheckCircle2, ShieldCheck } from "lucide-react";
import type { CookbookInvitePreview } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { queryKeys } from "@/lib/queries/app-queries";

interface InviteAcceptViewProps {
  token: string;
  preview: CookbookInvitePreview | null;
  isAuthenticated: boolean;
}

export function InviteAcceptView({
  token,
  preview,
  isAuthenticated,
}: InviteAcceptViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAccept() {
    setAccepting(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: cookbookId, error: rpcError } = await supabase.rpc(
        "accept_cookbook_invite",
        { p_token: token }
      );
      if (rpcError || !cookbookId) {
        throw rpcError ?? new Error("Não foi possível aceitar o convite.");
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.cookbooks() });
      router.push(`/livros/${cookbookId}`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Convite inválido ou expirado."
      );
      setAccepting(false);
    }
  }

  return (
    <main className="min-h-dvh bg-canvas text-ink flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <BrandLogo className="w-16 h-16 mx-auto" />
          <p className="text-sm font-bold text-brand">Minhas Receitas</p>
        </div>

        {!preview ? (
          <section className="bg-surface border border-border-subtle rounded-3xl p-7 text-center space-y-4">
            <h1 className="text-xl font-bold text-ink">
              Convite inválido ou revogado
            </h1>
            <p className="text-sm text-ink-muted">
              Este link de convite não está mais ativo. Peça um novo convite ao dono do livro.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center min-h-11 px-5 rounded-xl bg-brand hover:bg-brand-hover text-white text-sm font-semibold transition-colors"
            >
              Ir para o aplicativo
            </Link>
          </section>
        ) : (
          <section className="bg-surface border border-border-subtle rounded-3xl overflow-hidden shadow-xs">
            <div className="bg-hero-gradient px-6 py-6 text-white space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#093D59] text-xs font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-brand" />
                Convite como {preview.role === "editor" ? "Editor" : "Leitor"}
              </span>
              <h1 className="text-2xl font-bold tracking-tight">
                {preview.title}
              </h1>
              {preview.description && (
                <p className="text-xs italic text-white/90">
                  {preview.description}
                </p>
              )}
            </div>

            <div className="p-6 space-y-5">
              <p className="text-sm text-ink-muted">
                <strong className="text-ink">{preview.owner_name}</strong>{" "}
                convidou você para participar deste livro colaborativo.
              </p>

              <div className="bg-metric rounded-2xl p-3.5 grid grid-cols-2 gap-2 text-center">
                <div className="flex flex-col items-center">
                  <span className="text-lg font-bold text-brand tabular-nums inline-flex items-center gap-1.5">
                    <Utensils className="w-4 h-4" />
                    {preview.recipe_count}
                  </span>
                  <span className="text-[11px] font-medium text-ink">
                    {preview.recipe_count === 1 ? "Receita" : "Receitas"}
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-lg font-bold text-brand tabular-nums inline-flex items-center gap-1.5">
                    <Users className="w-4 h-4" />
                    {preview.member_count}
                  </span>
                  <span className="text-[11px] font-medium text-ink">
                    {preview.member_count === 1 ? "Membro" : "Membros"}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-tint/70 p-3 text-xs text-ink flex items-start gap-2">
                <BookOpen className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                <span>
                  {preview.role === "editor"
                    ? "Como Editor, você poderá consultar, adicionar e editar receitas deste livro."
                    : "Como Leitor, você poderá consultar todas as receitas, ajustar porções e usar timers."}
                </span>
              </div>

              {error && (
                <p className="text-xs rounded-xl px-3.5 py-2.5 bg-danger/10 text-danger">
                  {error}
                </p>
              )}

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleAccept}
                  disabled={accepting}
                  className="w-full min-h-12 px-5 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {accepting ? "Entrando no livro..." : "Aceitar convite e abrir livro"}
                </button>
              ) : (
                <Link
                  href={`/login?next=${encodeURIComponent(`/convite/${token}`)}`}
                  className="w-full min-h-12 px-5 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Entrar para aceitar convite
                </Link>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
