"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  LayoutList,
  LayoutGrid,
  Clock,
  Utensils,
  Star,
  ClipboardPaste,
  FilePlus2,
  X,
} from "lucide-react";
import type { Recipe } from "@/types/database";
import { getCoverPublicUrl } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { useNetworkStatus } from "@/components/network-status-provider";
import {
  getCachedRecipes,
} from "@/lib/offline/recipe-cache";
import { recipesQueryOptions } from "@/lib/queries/app-queries";

interface RecipeListViewProps {
  initialRecipes?: Recipe[];
}

function formatYieldShort(servings: number, yieldUnit?: string | null): string {
  const unit = (yieldUnit ?? "").trim() || "porções";
  if (servings === 1) {
    const lower = unit.toLowerCase();
    if (lower === "porções") return "1 porção";
    if (lower === "unidades") return "1 unidade";
    if (lower === "fatias") return "1 fatia";
  }
  return `${servings} ${unit}`;
}

export function RecipeListView({ initialRecipes }: RecipeListViewProps = {}) {
  const { isOnline } = useNetworkStatus();
  const { data: recipes, isPending } = useQuery({
    ...recipesQueryOptions(),
    initialData: initialRecipes,
  });
  const [cachedFallback, setCachedFallback] = useState<Recipe[]>([]);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  useEffect(() => {
    if ((!recipes || recipes.length === 0) && !isOnline) {
      void getCachedRecipes().then((rows) => {
        if (rows.length > 0) setCachedFallback(rows);
      });
    }
  }, [recipes, isOnline]);

  const effectiveRecipes =
    recipes && recipes.length > 0 ? recipes : cachedFallback;
  const showSkeleton = isPending && recipes === undefined && cachedFallback.length === 0;

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of effectiveRecipes) {
      for (const tag of r.tags ?? []) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag);
  }, [effectiveRecipes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return effectiveRecipes.filter((r) => {
      if (selectedTag && !(r.tags ?? []).includes(selectedTag)) return false;
      if (!q) return true;
      const inTitle = r.title.toLowerCase().includes(q);
      const inTags = (r.tags ?? []).some((t) => t.toLowerCase().includes(q));
      const inIngredients = (r.recipe_ingredients ?? []).some((ing) =>
        ing.name.toLowerCase().includes(q)
      );
      return inTitle || inTags || inIngredients;
    });
  }, [effectiveRecipes, query, selectedTag]);

  return (
    <div className="md:max-w-5xl md:mx-auto md:px-6 md:pt-6 space-y-5">
      {/* Cabeçalho com Gradiente Azul (alinhado ao Hero da tela de receita) */}
      <header className="bg-hero-gradient px-5 pt-5 pb-5 md:rounded-[24px] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo className="w-11 h-11 md:hidden" />
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white truncate">
                Minhas Receitas
              </h1>
              <p className="text-xs sm:text-sm text-white/85 tabular-nums">
                {showSkeleton ? (
                  "Carregando receitas..."
                ) : (
                  <>
                    {effectiveRecipes.length}{" "}
                    {effectiveRecipes.length === 1 ? "receita salva" : "receitas salvas"}
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/15 border border-white/25 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="Visualização em lista"
              aria-pressed={viewMode === "list"}
              className={`min-w-9 min-h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-white text-brand shadow-2xs"
                  : "text-white/85 hover:text-white"
              }`}
            >
              <LayoutList className="w-4 h-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Visualização em grade"
              aria-pressed={viewMode === "grid"}
              className={`min-w-9 min-h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-white text-brand shadow-2xs"
                  : "text-white/85 hover:text-white"
              }`}
            >
              <LayoutGrid className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Campo de busca integrado ao topo */}
        <div className="relative">
          <Search
            className="w-4 h-4 text-brand absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={2}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome, ingrediente ou categoria..."
            aria-label="Buscar receitas"
            className="w-full min-h-11 pl-10 pr-10 rounded-full bg-surface text-sm text-ink placeholder:text-ink-muted shadow-xs focus:outline-none focus:ring-2 focus:ring-white/80"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      <div className="px-5 md:px-0 space-y-5">
        {/* Tag / Category Chips */}
        {allTags.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-5 px-5 md:mx-0 md:px-0">
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                selectedTag === null
                  ? "bg-brand text-white"
                  : "bg-tint text-ink hover:bg-tint/80"
              }`}
            >
              Todas
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  selectedTag === tag
                    ? "bg-brand text-white"
                    : "bg-tint text-ink hover:bg-tint/80"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {/* Loading Skeleton (apenas na primeira carga sem cache) */}
        {showSkeleton ? (
          <ul className="space-y-3" aria-busy="true" aria-label="Carregando receitas">
            {[0, 1, 2, 3].map((item) => (
              <li
                key={item}
                className="flex items-center gap-3.5 p-3 rounded-2xl bg-surface border border-border-subtle"
              >
                <div className="w-[74px] h-[74px] rounded-xl bg-tint animate-pulse shrink-0" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-5 w-2/3 rounded-lg bg-tint animate-pulse" />
                  <div className="h-3.5 w-1/2 rounded-lg bg-tint/70 animate-pulse" />
                  <div className="flex gap-1.5">
                    <div className="h-4 w-14 rounded-full bg-tint/70 animate-pulse" />
                    <div className="h-4 w-16 rounded-full bg-tint/70 animate-pulse" />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : effectiveRecipes.length === 0 ? (
          <section className="bg-surface border border-border-subtle rounded-3xl p-8 text-center space-y-5 mt-2">
            <BrandLogo className="w-16 h-16 mx-auto" />
            <div className="space-y-1.5 max-w-sm mx-auto">
              <h2 className="text-xl font-bold tracking-tight text-ink">
                Seu caderno ainda está em branco
              </h2>
              <p className="text-sm text-ink-muted">
                Traga suas receitas do bloco de notas em segundos ou crie a primeira do zero.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/receitas/nova?modo=colar"
                className="w-full sm:w-auto min-h-11 px-5 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ClipboardPaste className="w-4 h-4" />
                Colar receita do bloco de notas
              </Link>
              <Link
                href="/receitas/nova"
                className="w-full sm:w-auto min-h-11 px-5 rounded-xl border border-border-subtle bg-canvas hover:bg-tint text-ink font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <FilePlus2 className="w-4 h-4" />
                Criar do zero
              </Link>
            </div>
          </section>
        ) : filtered.length === 0 ? (
          <div className="bg-surface border border-border-subtle rounded-2xl p-8 text-center space-y-2">
            <p className="text-lg font-bold text-ink">
              Nenhuma receita encontrada
            </p>
            <p className="text-sm text-ink-muted">
              Tente outro termo de busca ou remova o filtro de categoria.
            </p>
          </div>
        ) : viewMode === "list" ? (
          <ul className="space-y-3">
            {filtered.map((recipe) => {
              const cover = getCoverPublicUrl(recipe.cover_image_path);
              return (
                <li key={recipe.id}>
                  <Link
                    href={`/receitas/${recipe.id}`}
                    className="flex items-center gap-3.5 p-3 rounded-2xl bg-surface border border-border-subtle hover:border-brand/45 hover:shadow-xs transition-all"
                  >
                    <div className="w-[74px] h-[74px] rounded-xl overflow-hidden bg-tint border border-border-subtle/70 shrink-0 flex items-center justify-center">
                      {cover ? (
                        <img
                          src={cover}
                          alt={recipe.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="text-2xl font-bold text-brand/75">
                          {recipe.title.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h2 className="text-[17px] leading-snug font-bold tracking-tight text-ink truncate">
                        {recipe.title}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-ink-muted tabular-nums">
                        {recipe.prep_time_min ? (
                          <span className="inline-flex items-center gap-1 text-brand font-semibold">
                            <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                            {recipe.prep_time_min} min
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1">
                          <Utensils className="w-3.5 h-3.5 text-brand" strokeWidth={1.75} />
                          {formatYieldShort(recipe.servings, recipe.yield_unit)}
                        </span>
                        {recipe.difficulty ? (
                          <span className="inline-flex items-center gap-0.5 text-brand font-semibold">
                            <Star className="w-3.5 h-3.5 fill-brand text-brand" />
                            {recipe.difficulty}/5
                          </span>
                        ) : null}
                      </div>

                      {recipe.tags?.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-hidden">
                          {recipe.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="px-2.5 py-0.5 rounded-full bg-tint text-[11px] font-semibold text-ink"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {filtered.map((recipe) => {
              const cover = getCoverPublicUrl(recipe.cover_image_path);
              return (
                <li key={recipe.id}>
                  <Link
                    href={`/receitas/${recipe.id}`}
                    className="block rounded-2xl overflow-hidden bg-surface border border-border-subtle hover:border-brand/45 hover:shadow-xs transition-all h-full"
                  >
                    <div className="aspect-[4/3] bg-tint flex items-center justify-center overflow-hidden relative">
                      {cover ? (
                        <img
                          src={cover}
                          alt={recipe.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="text-3xl font-bold text-brand/70">
                          {recipe.title.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      {recipe.tags?.[0] && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-white/95 text-[#093D59] text-[10px] font-semibold shadow-2xs max-w-[110px] truncate">
                          {recipe.tags[0]}
                        </span>
                      )}
                    </div>
                    <div className="p-3 space-y-1">
                      <h2 className="text-base leading-snug font-bold tracking-tight text-ink line-clamp-2">
                        {recipe.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-muted tabular-nums">
                        {recipe.prep_time_min ? (
                          <span className="font-semibold text-brand">
                            {recipe.prep_time_min} min
                          </span>
                        ) : null}
                        <span>{formatYieldShort(recipe.servings, recipe.yield_unit)}</span>
                        {recipe.difficulty ? (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-brand">
                            <Star className="w-3 h-3 fill-brand text-brand" />
                            {recipe.difficulty}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
