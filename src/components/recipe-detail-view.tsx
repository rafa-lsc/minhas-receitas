"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  MoreVertical,
  Pencil,
  Trash2,
  Check,
  Timer,
  Star,
} from "lucide-react";
import type { Recipe, RecipeIngredient } from "@/types/database";
import { formatQuantity } from "@/lib/parser/recipe-parser";
import { createClient, getCoverPublicUrl } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/brand-logo";

interface RecipeDetailViewProps {
  recipe: Recipe;
  canEdit: boolean;
  isOwner: boolean;
}

const COMPACT_UNITS = new Set(["g", "kg", "ml", "l"]);

function formatYieldLabel(servings: number, yieldUnit?: string | null): string {
  const unit = (yieldUnit ?? "").trim() || "porções";
  if (servings === 1) {
    const lower = unit.toLowerCase();
    if (lower === "porções") return "1 porção";
    if (lower === "unidades") return "1 unidade";
    if (lower === "fatias") return "1 fatia";
    if (lower === "pratos") return "1 prato";
    if (lower === "copos") return "1 copo";
  }
  return `${servings} ${unit}`;
}

function toSafeExternalHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function formatIngredientText(ing: RecipeIngredient): string {
  const qtyLabel = formatQuantity(ing.quantity);
  const unit = ing.unit.trim();
  const name = ing.name.trim();

  if (unit.toLowerCase() === "a gosto") {
    return `${name} a gosto`;
  }

  if (qtyLabel && unit) {
    const measure = COMPACT_UNITS.has(unit.toLowerCase())
      ? `${qtyLabel}${unit}`
      : `${qtyLabel} ${unit}`;
    return `${measure} de ${name}`;
  }

  if (qtyLabel) {
    return `${qtyLabel} ${name}`;
  }

  if (unit) {
    return `${unit} ${name}`;
  }

  return name;
}

export function RecipeDetailView({
  recipe,
  canEdit,
  isOwner,
}: RecipeDetailViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"info" | "recipe">("info");
  const [checkedIds, setCheckedIds] = useState<Set<number>>(new Set());
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const coverUrl = getCoverPublicUrl(recipe.cover_image_path);
  const primaryCategory = recipe.tags?.[0] ?? null;
  const secondaryTags = (recipe.tags ?? []).slice(1);
  const references = (recipe.reference_urls ?? []).filter((u) => u.trim().length > 0);
  const difficulty =
    typeof recipe.difficulty === "number" &&
    recipe.difficulty >= 1 &&
    recipe.difficulty <= 5
      ? recipe.difficulty
      : null;

  const ingredients = [...(recipe.recipe_ingredients ?? [])].sort(
    (a, b) => a.position - b.position
  );
  const steps = [...(recipe.recipe_steps ?? [])].sort(
    (a, b) => a.step_number - b.step_number
  );

  // Close actions dropdown on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  function toggleIngredient(idx: number) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  async function handleDelete() {
    setMenuOpen(false);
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

  const showActionsMenu = canEdit || isOwner;

  return (
    <article className="md:max-w-4xl md:mx-auto md:px-6 md:pt-6">
      {/* Hero Header com Gradiente Azul (Figma: 11:27 / 24:3) */}
      <header className="bg-hero-gradient px-5 pt-5 pb-0 md:rounded-t-[24px] relative">
        {/* Linha superior: ‹ Voltar à esquerda, Categoria + botão discreto ⋮ à direita */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="bg-white hover:bg-white/90 text-[#093D59] rounded-full px-3 py-1.5 text-[13px] leading-[18px] font-semibold inline-flex items-center gap-1 shadow-2xs transition-colors"
          >
            <ChevronLeft className="w-4 h-4 -ml-1" strokeWidth={2.25} />
            <span>Voltar</span>
          </Link>

          <div className="flex items-center gap-2">
            {primaryCategory && (
              <span className="bg-white text-[#093D59] rounded-full px-3 py-1.5 text-[13px] leading-[18px] font-semibold shadow-2xs max-w-[160px] truncate">
                {primaryCategory}
              </span>
            )}

            {showActionsMenu && (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Mais opções da receita"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  disabled={deleting}
                  className="bg-white hover:bg-white/90 text-[#093D59] rounded-full w-[30px] h-[30px] flex items-center justify-center shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  <MoreVertical className="w-4 h-4" strokeWidth={2.25} />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-48 rounded-2xl bg-surface border border-border-subtle shadow-lg py-1.5 z-30"
                  >
                    {canEdit && (
                      <Link
                        href={`/receitas/${recipe.id}/editar`}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="w-full px-3.5 py-2.5 text-sm font-medium text-ink hover:bg-tint flex items-center gap-2.5 transition-colors"
                      >
                        <Pencil className="w-4 h-4 text-brand" strokeWidth={1.75} />
                        Editar receita
                      </Link>
                    )}
                    {isOwner && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleDelete}
                        disabled={deleting}
                        className="w-full px-3.5 py-2.5 text-sm font-medium text-danger hover:bg-danger/10 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        {deleting ? "Excluindo..." : "Excluir receita"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Foto de capa (Figma: rounded-[16px] border-[#1A5A7B] h-[224px] mobile) */}
        <div className="mt-[18px] h-[224px] sm:h-[280px] md:h-[320px] w-full rounded-[16px] border border-border-photo overflow-hidden bg-tint relative">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-tint text-ink-muted">
              <BrandLogo className="w-20 h-20" withContainer={false} />
              <span className="text-xs font-medium text-ink-muted">
                Sem foto de capa
              </span>
            </div>
          )}
        </div>

        {/* Abas estilo fichário (Figma: Informações | Receita) */}
        <div
          role="tablist"
          aria-label="Seções da receita"
          className="mt-8 flex items-end"
        >
          <button
            type="button"
            role="tab"
            id="tab-info"
            aria-selected={activeTab === "info"}
            aria-controls="panel-info"
            onClick={() => setActiveTab("info")}
            className={`h-[38px] px-4 text-[14px] leading-[20px] font-semibold transition-colors cursor-pointer ${
              activeTab === "info"
                ? "bg-canvas text-brand rounded-t-[10px] z-10"
                : "bg-transparent text-white border border-b-0 border-border-on-hero rounded-t-[9px] hover:bg-white/10"
            }`}
          >
            Informações
          </button>

          <button
            type="button"
            role="tab"
            id="tab-recipe"
            aria-selected={activeTab === "recipe"}
            aria-controls="panel-recipe"
            onClick={() => setActiveTab("recipe")}
            className={`h-[38px] px-4 -ml-px text-[14px] leading-[20px] font-semibold transition-colors cursor-pointer ${
              activeTab === "recipe"
                ? "bg-canvas text-brand rounded-t-[10px] z-10"
                : "bg-transparent text-white border border-b-0 border-border-on-hero rounded-t-[9px] hover:bg-white/10"
            }`}
          >
            Receita
          </button>
        </div>
      </header>

      {/* Conteúdo das Abas */}
      <div className="bg-canvas px-6 pt-5 pb-10 md:px-8 md:pt-7 md:rounded-b-[24px] md:border md:border-t-0 md:border-border-subtle">
        {activeTab === "info" ? (
          <div
            id="panel-info"
            role="tabpanel"
            aria-labelledby="tab-info"
            className="space-y-6"
          >
            {/* Título e Descrição (itálico apenas na descrição) */}
            <div className="space-y-1.5">
              <h1 className="text-[36px] leading-[43px] font-bold tracking-[-0.9px] text-ink">
                {recipe.title}
              </h1>

              {recipe.description?.trim() && (
                <p className="text-[14px] leading-[21px] italic text-ink whitespace-pre-line">
                  {recipe.description}
                </p>
              )}
            </div>

            {/* Card de Métricas: Dificuldade, Tempo total e Rendimento */}
            <div className="bg-metric rounded-[12px] min-h-[70px] py-3 px-2 grid grid-cols-3 items-center gap-1">
              {/* Dificuldade */}
              <div className="flex flex-col items-center justify-center gap-1 text-center">
                <div
                  className="flex items-center justify-center gap-0.5 h-[22px]"
                  aria-label={
                    difficulty
                      ? `Dificuldade ${difficulty} de 5`
                      : "Dificuldade não informada"
                  }
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = difficulty !== null && star <= difficulty;
                    return (
                      <Star
                        key={star}
                        className={`w-[16px] h-[16px] ${
                          filled
                            ? "fill-brand text-brand"
                            : difficulty !== null
                              ? "text-brand/60"
                              : "text-brand/30"
                        }`}
                        strokeWidth={1.6}
                      />
                    );
                  })}
                </div>
                <span className="text-[11px] leading-[15px] font-medium text-ink">
                  Dificuldade
                </span>
              </div>

              {/* Tempo total */}
              <div className="flex flex-col items-center justify-center gap-0.5 text-center">
                <span className="text-[17px] leading-[22px] font-bold text-brand tabular-nums">
                  {recipe.prep_time_min ? `${recipe.prep_time_min} min` : "—"}
                </span>
                <span className="text-[11px] leading-[15px] font-medium text-ink">
                  Tempo total
                </span>
              </div>

              {/* Rendimento */}
              <div className="flex flex-col items-center justify-center gap-0.5 text-center">
                <span className="text-[17px] leading-[22px] font-bold text-brand tabular-nums">
                  {formatYieldLabel(recipe.servings, recipe.yield_unit)}
                </span>
                <span className="text-[11px] leading-[15px] font-medium text-ink">
                  Rendimento
                </span>
              </div>
            </div>

            {/* Referências */}
            {references.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-[19px] leading-[25px] font-bold text-ink">
                  Referências
                </h2>
                <ul className="space-y-3">
                  {references.map((url, index) => {
                    const safeHref = toSafeExternalHref(url);
                    return (
                      <li key={`${url}-${index}`} className="text-[13px] leading-[18px]">
                        {safeHref ? (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-ink hover:text-brand underline-offset-2 hover:underline break-all transition-colors"
                          >
                            {url}
                          </a>
                        ) : (
                          <span className="text-ink break-words">{url}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Tags adicionais (além da categoria principal no topo) */}
            {secondaryTags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {secondaryTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-tint text-xs font-medium text-ink"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div
            id="panel-recipe"
            role="tabpanel"
            aria-labelledby="tab-recipe"
            className="space-y-9 md:space-y-0 md:grid md:grid-cols-12 md:gap-10 items-start"
          >
            {/* Ingredientes */}
            <section className="space-y-4 md:col-span-5">
              <h2 className="text-[36px] leading-[43px] font-bold tracking-[-0.9px] text-ink">
                Ingredientes
              </h2>

              {ingredients.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  Nenhum ingrediente cadastrado.
                </p>
              ) : (
                <ul className="space-y-3">
                  {ingredients.map((ing, idx) => {
                    const checked = checkedIds.has(idx);
                    const prevGroup = idx > 0 ? ingredients[idx - 1].group_name : "";
                    const showGroupHeader =
                      Boolean(ing.group_name?.trim()) &&
                      ing.group_name !== prevGroup;

                    return (
                      <li key={ing.id ?? idx} className="space-y-2">
                        {showGroupHeader && (
                          <p className="text-xs font-bold uppercase tracking-wider text-brand pt-2">
                            {ing.group_name}
                          </p>
                        )}
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => toggleIngredient(idx)}
                          className="w-full flex items-start gap-3 text-left group cursor-pointer"
                        >
                          <span
                            className={`w-[22px] h-[22px] rounded-[4px] border border-brand flex items-center justify-center shrink-0 transition-colors mt-0.5 ${
                              checked
                                ? "bg-brand text-white"
                                : "bg-transparent group-hover:bg-tint"
                            }`}
                          >
                            {checked && (
                              <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
                            )}
                          </span>

                          <span
                            className={`text-[15px] leading-[22px] font-normal text-ink transition-opacity ${
                              checked ? "line-through opacity-50" : ""
                            }`}
                          >
                            {formatIngredientText(ing)}
                            {ing.note?.trim() && (
                              <span className="text-ink-muted"> ({ing.note})</span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Modo de preparo */}
            <section className="space-y-4 md:col-span-7">
              <h2 className="text-[36px] leading-[43px] font-bold tracking-[-0.9px] text-ink">
                Modo de preparo
              </h2>

              {steps.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  Nenhum passo cadastrado.
                </p>
              ) : (
                <ol className="space-y-5">
                  {steps.map((step) => (
                    <li key={step.id ?? step.step_number} className="space-y-2">
                      <p className="text-[15px] leading-[23px] font-normal text-ink whitespace-pre-line">
                        {step.instruction}
                      </p>

                      {step.timer_seconds && step.timer_seconds > 0 && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tint text-brand text-xs font-semibold tabular-nums">
                          <Timer className="w-3.5 h-3.5" strokeWidth={2} />
                          {Math.round(step.timer_seconds / 60)} min
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </div>
    </article>
  );
}
