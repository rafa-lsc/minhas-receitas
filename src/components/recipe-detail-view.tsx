"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Utensils,
  Pencil,
  Trash2,
  Check,
  Timer,
} from "lucide-react";
import type { Recipe } from "@/types/database";
import { formatQuantity } from "@/lib/parser/recipe-parser";
import { createClient, getCoverPublicUrl } from "@/lib/supabase/client";

interface RecipeDetailViewProps {
  recipe: Recipe;
  canEdit: boolean;
  isOwner: boolean;
}

export function RecipeDetailView({
  recipe,
  canEdit,
  isOwner,
}: RecipeDetailViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"ingredients" | "steps">("ingredients");
  const [checkedIds, setCheckedIds] = useState<Set<number>>(new Set());
  const [deleting, setDeleting] = useState(false);

  const coverUrl = getCoverPublicUrl(recipe.cover_image_path);
  const ingredients = [...(recipe.recipe_ingredients ?? [])].sort(
    (a, b) => a.position - b.position
  );
  const steps = [...(recipe.recipe_steps ?? [])].sort(
    (a, b) => a.step_number - b.step_number
  );

  function toggleIngredient(idx: number) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  async function handleDelete() {
    if (!confirm("Deseja realmente excluir esta receita?")) return;
    setDeleting(true);
    const supabase = createClient();
    const { error } = await supabase.from("recipes").delete().eq("id", recipe.id);
    if (!error) {
      router.push("/");
      router.refresh();
    } else {
      setDeleting(false);
      alert("Não foi possível excluir a receita.");
    }
  }

  const ingredientsList = (
    <section className="space-y-3">
      <h2 className="hidden md:block font-display text-xl font-semibold text-ink">
        Ingredientes
      </h2>
      {ingredients.length === 0 ? (
        <p className="text-sm text-ink-muted">Nenhum ingrediente cadastrado.</p>
      ) : (
        <ul className="space-y-2">
          {ingredients.map((ing, idx) => {
            const checked = checkedIds.has(idx);
            const qtyLabel = formatQuantity(ing.quantity);
            return (
              <li key={ing.id ?? idx}>
                <button
                  type="button"
                  onClick={() => toggleIngredient(idx)}
                  className={`w-full min-h-11 px-3.5 py-2.5 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                    checked
                      ? "bg-subtle/60 border-border-subtle/60 opacity-65"
                      : "bg-surface border-border-subtle hover:border-terracotta/40"
                  }`}
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? "bg-slate-blue border-slate-blue text-white"
                        : "border-border-subtle bg-canvas"
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                  </span>
                  <span className={`text-[15px] leading-snug ${checked ? "line-through" : ""}`}>
                    {qtyLabel && (
                      <strong className="font-semibold text-terracotta tabular-nums mr-1">
                        {qtyLabel}
                      </strong>
                    )}
                    {ing.unit && (
                      <span className="font-medium text-ink mr-1">{ing.unit}</span>
                    )}
                    <span className="text-ink">{ing.name}</span>
                    {ing.note && (
                      <span className="text-ink-muted text-sm"> ({ing.note})</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  const stepsList = (
    <section className="space-y-3">
      <h2 className="hidden md:block font-display text-xl font-semibold text-ink">
        Modo de preparo
      </h2>
      {steps.length === 0 ? (
        <p className="text-sm text-ink-muted">Nenhum passo cadastrado.</p>
      ) : (
        <ol className="space-y-3.5">
          {steps.map((step) => (
            <li
              key={step.id ?? step.step_number}
              className="bg-surface border border-border-subtle rounded-2xl p-4 flex items-start gap-3.5"
            >
              <span className="w-7 h-7 rounded-full bg-terracotta/12 text-terracotta font-semibold text-sm flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                {step.step_number}
              </span>
              <div className="space-y-2 flex-1">
                <p className="text-[15px] leading-relaxed text-ink whitespace-pre-line">
                  {step.instruction}
                </p>
                {step.timer_seconds && step.timer_seconds > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-timer/15 text-amber-timer text-xs font-semibold tabular-nums">
                    <Timer className="w-3.5 h-3.5" />
                    {Math.round(step.timer_seconds / 60)} min
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  return (
    <article className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-5">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/"
          className="min-w-11 min-h-11 -ml-2 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
          aria-label="Voltar para receitas"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
        </Link>

        <div className="flex items-center gap-1.5">
          {canEdit && (
            <Link
              href={`/receitas/${recipe.id}/editar`}
              className="min-h-10 px-3.5 rounded-xl bg-subtle hover:bg-border-subtle/70 text-ink text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar
            </Link>
          )}
          {isOwner && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              aria-label="Excluir receita"
              className="min-w-10 min-h-10 rounded-xl bg-subtle hover:bg-danger/15 text-ink-muted hover:text-danger flex items-center justify-center transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Hero Header */}
      <header className="space-y-4">
        {coverUrl && (
          <div className="aspect-[16/10] max-h-80 w-full rounded-3xl overflow-hidden bg-subtle border border-border-subtle">
            <img
              src={coverUrl}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            {recipe.title}
          </h1>

          <div className="flex flex-wrap items-center gap-3 text-sm text-ink-muted tabular-nums">
            {recipe.prep_time_min ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
                {recipe.prep_time_min} min
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <Utensils className="w-4 h-4 text-slate-blue" strokeWidth={1.75} />
              {recipe.servings} {recipe.servings === 1 ? "porção" : "porções"}
            </span>
          </div>

          {recipe.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {recipe.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full bg-subtle text-xs font-medium text-slate-blue"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Mobile Sticky Tabs */}
      <div className="md:hidden sticky top-0 z-10 -mx-4 px-4 py-2 bg-canvas/95 backdrop-blur-sm border-b border-border-subtle">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-subtle">
          <button
            type="button"
            onClick={() => setActiveTab("ingredients")}
            className={`min-h-11 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "ingredients"
                ? "bg-surface text-terracotta shadow-2xs"
                : "text-ink-muted"
            }`}
          >
            Ingredientes ({ingredients.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("steps")}
            className={`min-h-11 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "steps"
                ? "bg-surface text-terracotta shadow-2xs"
                : "text-ink-muted"
            }`}
          >
            Preparo ({steps.length})
          </button>
        </div>
      </div>

      {/* Mobile Tabbed Content */}
      <div className="md:hidden">
        {activeTab === "ingredients" ? ingredientsList : stepsList}
      </div>

      {/* Tablet / Desktop 2-Column Layout */}
      <div className="hidden md:grid md:grid-cols-12 md:gap-8 items-start">
        <div className="md:col-span-5 sticky top-6">{ingredientsList}</div>
        <div className="md:col-span-7">{stepsList}</div>
      </div>
    </article>
  );
}
