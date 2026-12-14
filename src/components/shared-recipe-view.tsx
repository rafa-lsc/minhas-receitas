"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { BookmarkPlus, LogIn, Sparkles } from "lucide-react";
import type { SharedRecipe } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { TimerProvider } from "@/components/timer-provider";
import { NetworkStatusProvider } from "@/components/network-status-provider";
import { RecipeDetailView } from "@/components/recipe-detail-view";
import { BrandLogo } from "@/components/brand-logo";
import { queryKeys } from "@/lib/queries/app-queries";

interface SharedRecipeViewProps {
  recipe: SharedRecipe;
  token: string;
  isAuthenticated: boolean;
  isOwner: boolean;
}

export function SharedRecipeView({
  recipe,
  token,
  isAuthenticated,
  isOwner,
}: SharedRecipeViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [cloning, setCloning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClone() {
    setCloning(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: newId, error: rpcError } = await supabase.rpc(
        "clone_shared_recipe",
        { p_share_token: token }
      );
      if (rpcError || !newId) {
        throw rpcError ?? new Error("Não foi possível salvar a receita.");
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.recipes() });
      router.push(`/receitas/${newId}`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar esta receita no seu livro."
      );
      setCloning(false);
    }
  }

  return (
    <NetworkStatusProvider>
      <TimerProvider>
        <div className="min-h-dvh bg-canvas text-ink pb-14">
          {/* Faixa superior pública de identificação e ação de clonagem */}
          <div className="bg-surface border-b border-border-subtle px-4 py-2.5 sticky top-0 z-30">
            <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandLogo className="w-8 h-8" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink truncate">
                    Minhas Receitas
                  </p>
                  <p className="text-[11px] text-ink-muted truncate">
                    Compartilhada por{" "}
                    <strong className="text-ink">
                      {recipe.author_name || "Cozinheiro"}
                    </strong>
                  </p>
                </div>
              </div>

              {isOwner ? (
                <Link
                  href={`/receitas/${recipe.id}`}
                  className="min-h-9 px-3.5 rounded-xl bg-tint hover:bg-tint/80 text-brand text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Abrir no meu livro
                </Link>
              ) : isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleClone}
                  disabled={cloning}
                  className="min-h-9 px-3.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  {cloning ? "Salvando cópia..." : "Salvar no meu livro"}
                </button>
              ) : (
                <Link
                  href={`/login?next=${encodeURIComponent(`/r/${token}`)}`}
                  className="min-h-9 px-3.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Entrar para salvar
                </Link>
              )}
            </div>

            {error && (
              <p className="max-w-4xl mx-auto mt-2 text-xs text-danger bg-danger/10 rounded-lg px-3 py-1.5">
                {error}
              </p>
            )}
          </div>

          <RecipeDetailView
            recipe={recipe}
            canEdit={false}
            isOwner={false}
            publicToken={token}
            backHref={isAuthenticated ? "/" : null}
          />
        </div>
      </TimerProvider>
    </NetworkStatusProvider>
  );
}
