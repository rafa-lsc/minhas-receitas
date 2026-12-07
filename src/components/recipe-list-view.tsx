"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  LayoutList,
  LayoutGrid,
  Clock,
  Utensils,
  ChefHat,
  ClipboardPaste,
  FilePlus2,
  X,
} from "lucide-react";
import type { Recipe } from "@/types/database";
import { getCoverPublicUrl } from "@/lib/supabase/client";

interface RecipeListViewProps {
  recipes: Recipe[];
}

export function RecipeListView({ recipes }: RecipeListViewProps) {
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of recipes) {
      for (const tag of r.tags ?? []) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag);
  }, [recipes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes.filter((r) => {
      if (selectedTag && !(r.tags ?? []).includes(selectedTag)) return false;
      if (!q) return true;
      const inTitle = r.title.toLowerCase().includes(q);
      const inTags = (r.tags ?? []).some((t) => t.toLowerCase().includes(q));
      const inIngredients = (r.recipe_ingredients ?? []).some((ing) =>
        ing.name.toLowerCase().includes(q)
      );
      return inTitle || inTags || inIngredients;
    });
  }, [recipes, query, selectedTag]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Minhas Receitas
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted tabular-nums">
            {recipes.length}{" "}
            {recipes.length === 1 ? "receita salva" : "receitas salvas"}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-subtle border border-border-subtle">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="Visualização em lista"
            aria-pressed={viewMode === "list"}
            className={`min-w-10 min-h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              viewMode === "list"
                ? "bg-surface text-terracotta shadow-2xs"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <LayoutList className="w-4 h-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Visualização em grade"
            aria-pressed={viewMode === "grid"}
            className={`min-w-10 min-h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              viewMode === "grid"
                ? "bg-surface text-terracotta shadow-2xs"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <LayoutGrid className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Search + Tag Chips */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome, ingrediente ou tag..."
            aria-label="Buscar receitas"
            className="w-full min-h-11 pl-10 pr-10 rounded-2xl bg-surface border border-border-subtle text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-terracotta/40"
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

        {allTags.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                selectedTag === null
                  ? "bg-terracotta text-white"
                  : "bg-subtle text-ink-muted hover:text-ink"
              }`}
            >
              Todas
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  selectedTag === tag
                    ? "bg-slate-blue text-white"
                    : "bg-subtle text-ink-muted hover:text-ink"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Empty State */}
      {recipes.length === 0 ? (
        <section className="bg-surface border border-border-subtle rounded-3xl p-8 text-center space-y-5 mt-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-subtle text-terracotta flex items-center justify-center">
            <ChefHat className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <div className="space-y-1.5 max-w-sm mx-auto">
            <h2 className="font-display text-xl font-semibold text-ink">
              Seu caderno ainda está em branco
            </h2>
            <p className="text-sm text-ink-muted">
              Traga suas receitas do bloco de notas em segundos ou crie a primeira do zero.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/receitas/nova?modo=colar"
              className="w-full sm:w-auto min-h-11 px-5 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ClipboardPaste className="w-4 h-4" />
              Colar receita do bloco de notas
            </Link>
            <Link
              href="/receitas/nova"
              className="w-full sm:w-auto min-h-11 px-5 rounded-xl border border-border-subtle bg-canvas hover:bg-subtle text-ink font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <FilePlus2 className="w-4 h-4" />
              Criar do zero
            </Link>
          </div>
        </section>
      ) : filtered.length === 0 ? (
        <div className="bg-surface border border-border-subtle rounded-2xl p-8 text-center space-y-2">
          <p className="font-display text-lg font-medium text-ink">
            Nenhuma receita encontrada
          </p>
          <p className="text-sm text-ink-muted">
            Tente outro termo de busca ou remova o filtro de tag.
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
                  className="flex items-center gap-3.5 p-3 rounded-2xl bg-surface border border-border-subtle hover:border-terracotta/40 transition-colors"
                >
                  <div className="w-[72px] h-[72px] rounded-xl overflow-hidden bg-subtle shrink-0 flex items-center justify-center">
                    {cover ? (
                      <img
                        src={cover}
                        alt={recipe.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="font-display text-2xl font-semibold text-terracotta/70">
                        {recipe.title.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="font-display text-[17px] leading-snug font-semibold text-ink truncate">
                      {recipe.title}
                    </h2>
                    <div className="flex items-center gap-3 text-xs text-ink-muted tabular-nums">
                      {recipe.prep_time_min ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {recipe.prep_time_min} min
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1">
                        <Utensils className="w-3.5 h-3.5" strokeWidth={1.75} />
                        {recipe.servings}{" "}
                        {recipe.servings === 1 ? "porção" : "porções"}
                      </span>
                    </div>
                    {recipe.tags?.length > 0 && (
                      <div className="flex items-center gap-1.5 pt-0.5 overflow-hidden">
                        {recipe.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-md bg-subtle text-[11px] font-medium text-slate-blue"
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
                  className="block rounded-2xl overflow-hidden bg-surface border border-border-subtle hover:border-terracotta/40 transition-colors h-full"
                >
                  <div className="aspect-[4/3] bg-subtle flex items-center justify-center overflow-hidden">
                    {cover ? (
                      <img
                        src={cover}
                        alt={recipe.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="font-display text-3xl font-semibold text-terracotta/65">
                        {recipe.title.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="p-3 space-y-1">
                    <h2 className="font-display text-base leading-snug font-semibold text-ink line-clamp-2">
                      {recipe.title}
                    </h2>
                    <div className="flex items-center gap-2 text-[11px] text-ink-muted tabular-nums">
                      {recipe.prep_time_min ? (
                        <span>{recipe.prep_time_min} min</span>
                      ) : null}
                      <span>
                        {recipe.servings} {recipe.servings === 1 ? "porção" : "porções"}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
