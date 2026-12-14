"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  MoreVertical,
  Pencil,
  Trash2,
  Check,
  Timer,
  Star,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  Play,
  Share2,
  ExternalLink,
} from "lucide-react";
import type { Recipe, RecipeIngredient } from "@/types/database";
import { createClient, getCoverPublicUrl } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { useTimers } from "@/components/timer-provider";
import { useNetworkStatus } from "@/components/network-status-provider";
import {
  MeasureConverterDialog,
  type ConverterPreset,
} from "@/components/measure-converter-dialog";
import { ShareRecipeDialog } from "@/components/share-recipe-dialog";
import {
  scaleQuantity,
  formatScaledQuantity,
  getQuickEquivalence,
  normalizeUnitKey,
} from "@/lib/kitchen/measures";
import { saveRecipeDetailToCache } from "@/lib/offline/recipe-cache";
import { queryKeys } from "@/lib/queries/app-queries";

interface RecipeDetailViewProps {
  recipe: Recipe;
  canEdit: boolean;
  isOwner: boolean;
  publicToken?: string | null;
  backHref?: string | null;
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

function formatMultiplier(base: number, desired: number): string {
  const ratio = desired / base;
  if (Math.abs(ratio - 0.5) < 0.02) return "½x";
  if (Math.abs(ratio - 0.25) < 0.02) return "¼x";
  if (Math.abs(ratio - 1.5) < 0.02) return "1,5x";
  if (Number.isInteger(ratio)) return `${ratio}x`;
  return `${Number(ratio.toFixed(1)).toString().replace(".", ",")}x`;
}

type ReferenceSegment =
  | { type: "text"; text: string }
  | { type: "link"; text: string; href: string };

const EMBEDDED_URL_REGEX =
  /(https?:\/\/[^\s<>"']+|(?:www\.)?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}(?:\/[^\s<>"']*)?)/gi;

function toSafeExternalHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    const hasValidProtocol =
      parsed.protocol === "http:" || parsed.protocol === "https:";
    const hasValidHost =
      parsed.hostname.includes(".") &&
      !parsed.hostname.startsWith(".") &&
      !parsed.hostname.endsWith(".");
    return hasValidProtocol && hasValidHost ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function trimTrailingUrlPunctuation(rawUrl: string): {
  url: string;
  trailing: string;
} {
  let url = rawUrl;
  let trailing = "";

  while (url.length > 0) {
    const last = url[url.length - 1];
    if (/[.,;:!?'"\]}]/.test(last)) {
      trailing = last + trailing;
      url = url.slice(0, -1);
      continue;
    }
    if (last === ")") {
      const opens = (url.match(/\(/g) ?? []).length;
      const closes = (url.match(/\)/g) ?? []).length;
      if (closes > opens) {
        trailing = last + trailing;
        url = url.slice(0, -1);
        continue;
      }
    }
    break;
  }

  return { url, trailing };
}

function parseReferenceSegments(raw: string): ReferenceSegment[] {
  const segments: ReferenceSegment[] = [];
  let lastIndex = 0;

  for (const match of raw.matchAll(EMBEDDED_URL_REGEX)) {
    const matchText = match[0];
    const start = match.index ?? 0;

    // Ignora domínios que fazem parte de um e-mail (ex: nome@gmail.com)
    if (start > 0 && raw[start - 1] === "@") {
      continue;
    }

    const { url, trailing } = trimTrailingUrlPunctuation(matchText);
    const safeHref = toSafeExternalHref(url);
    if (!safeHref) continue;

    if (start > lastIndex) {
      segments.push({ type: "text", text: raw.slice(lastIndex, start) });
    }
    segments.push({ type: "link", text: url, href: safeHref });

    const endOfUrl = start + matchText.length - trailing.length;
    lastIndex = endOfUrl;
  }

  if (lastIndex < raw.length) {
    segments.push({ type: "text", text: raw.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: "text", text: raw }];
}

function formatIngredientText(
  ing: RecipeIngredient,
  scaledQty: number | null
): string {
  const qtyLabel = formatScaledQuantity(scaledQty, ing.unit);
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
  publicToken = null,
  backHref = "/",
}: RecipeDetailViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { startTimer } = useTimers();
  const { isOnline } = useNetworkStatus();

  const [activeTab, setActiveTab] = useState<"info" | "recipe">("info");
  const [checkedIds, setCheckedIds] = useState<Set<number>>(new Set());
  const [desiredServings, setDesiredServings] = useState<number>(
    Math.max(1, recipe.servings || 1)
  );
  const [converterOpen, setConverterOpen] = useState(false);
  const [converterPreset, setConverterPreset] = useState<ConverterPreset | null>(
    null
  );
  const [shareOpen, setShareOpen] = useState(false);
  const [quickTimerOpen, setQuickTimerOpen] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("10");
  const [justStartedStep, setJustStartedStep] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const baseServings = Math.max(1, recipe.servings || 1);
  const isScaled = desiredServings !== baseServings;

  // Salva receita completa automaticamente no IndexedDB para leitura offline
  useEffect(() => {
    void saveRecipeDetailToCache(recipe);
  }, [recipe]);

  // Reset servings if navigating to a different recipe
  useEffect(() => {
    setDesiredServings(Math.max(1, recipe.servings || 1));
    setCheckedIds(new Set());
  }, [recipe.id, recipe.servings]);

  const coverUrl = getCoverPublicUrl(recipe.cover_image_path);
  const primaryCategory = recipe.tags?.[0] ?? null;
  const secondaryTags = (recipe.tags ?? []).slice(1);
  const references = (recipe.reference_urls ?? []).filter(
    (u) => u.trim().length > 0
  );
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

  function openConverter(preset: ConverterPreset | null = null) {
    setConverterPreset(preset);
    setConverterOpen(true);
  }

  function handleStartStepTimer(stepNumber: number, seconds: number) {
    startTimer(`${recipe.title} · Passo ${stepNumber}`, seconds);
    setJustStartedStep(stepNumber);
    window.setTimeout(() => {
      setJustStartedStep((curr) => (curr === stepNumber ? null : curr));
    }, 1500);
  }

  function handleStartCustomTimer(e: React.FormEvent) {
    e.preventDefault();
    const mins = Number(customMinutes.replace(",", "."));
    if (!Number.isFinite(mins) || mins <= 0) return;
    startTimer(`${recipe.title} (${customMinutes} min)`, Math.round(mins * 60));
    setQuickTimerOpen(false);
  }

  async function handleDelete() {
    if (!isOnline) return;
    setMenuOpen(false);
    if (!confirm("Deseja realmente excluir esta receita?")) return;
    setDeleting(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("recipes")
      .delete()
      .eq("id", recipe.id);
    if (!error) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.recipes() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.cookbooks() });
      router.push("/");
      router.refresh();
    } else {
      setDeleting(false);
      alert("Não foi possível excluir a receita.");
    }
  }

  const showActionsMenu = true;

  return (
    <article className="md:max-w-4xl md:mx-auto md:px-6 md:pt-6">
      {/* Hero Header com Gradiente Azul (Figma: 11:27 / 24:3) */}
      <header className="bg-hero-gradient px-5 pt-5 pb-0 md:rounded-t-[24px] relative">
        {/* Linha superior: ‹ Voltar à esquerda, Categoria + botão discreto ⋮ à direita */}
        <div className="flex items-center justify-between gap-2">
          {backHref ? (
            <Link
              href={backHref}
              className="bg-white hover:bg-white/90 text-[#093D59] rounded-full px-3 py-1.5 text-[13px] leading-[18px] font-semibold inline-flex items-center gap-1 shadow-2xs transition-colors"
            >
              <ChevronLeft className="w-4 h-4 -ml-1" strokeWidth={2.25} />
              <span>Voltar</span>
            </Link>
          ) : (
            <span />
          )}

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
                    className="absolute right-0 mt-2 w-52 rounded-2xl bg-surface border border-border-subtle shadow-lg py-1.5 z-30"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setShareOpen(true);
                      }}
                      className="w-full px-3.5 py-2.5 text-sm font-medium text-ink hover:bg-tint flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                    >
                      <Share2
                        className="w-4 h-4 text-brand"
                        strokeWidth={1.75}
                      />
                      Compartilhar
                    </button>

                    {canEdit &&
                      (isOnline ? (
                        <Link
                          href={`/receitas/${recipe.id}/editar`}
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="w-full px-3.5 py-2.5 text-sm font-medium text-ink hover:bg-tint flex items-center gap-2.5 transition-colors"
                        >
                          <Pencil
                            className="w-4 h-4 text-brand"
                            strokeWidth={1.75}
                          />
                          Editar receita
                        </Link>
                      ) : (
                        <span
                          role="menuitem"
                          aria-disabled="true"
                          className="w-full px-3.5 py-2.5 text-sm font-medium text-ink-muted/60 flex items-center gap-2.5 cursor-not-allowed"
                        >
                          <Pencil className="w-4 h-4" strokeWidth={1.75} />
                          Editar (offline)
                        </span>
                      ))}

                    {isOwner && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleDelete}
                        disabled={deleting || !isOnline}
                        className="w-full px-3.5 py-2.5 text-sm font-medium text-danger hover:bg-danger/10 flex items-center gap-2.5 transition-colors cursor-pointer text-left disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        {deleting
                          ? "Excluindo..."
                          : isOnline
                            ? "Excluir receita"
                            : "Excluir (offline)"}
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

              {recipe.original_author_name && (
                <p className="text-xs text-ink-muted pt-0.5">
                  Receita salva de{" "}
                  <strong className="text-ink font-semibold">
                    {recipe.original_author_name}
                  </strong>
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
                  {formatYieldLabel(desiredServings, recipe.yield_unit)}
                </span>
                <span className="text-[11px] leading-[15px] font-medium text-ink">
                  {isScaled ? "Rendimento (ajust.)" : "Rendimento"}
                </span>
              </div>
            </div>

            {/* Referências */}
            {references.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-[19px] leading-[25px] font-bold text-ink">
                  Referências
                </h2>
                <ul className="space-y-2.5">
                  {references.map((rawRef, index) => {
                    const segments = parseReferenceSegments(rawRef);
                    const isSingleLink =
                      segments.length === 1 && segments[0].type === "link";

                    return (
                      <li
                        key={`${rawRef}-${index}`}
                        className="text-[14px] leading-[20px]"
                      >
                        {isSingleLink && segments[0].type === "link" ? (
                          <a
                            href={segments[0].href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-start gap-2 py-1 text-brand hover:text-brand-hover font-medium underline underline-offset-2 break-all transition-colors"
                          >
                            <ExternalLink
                              className="w-4 h-4 shrink-0 mt-0.5"
                              strokeWidth={2}
                            />
                            <span>{segments[0].text}</span>
                          </a>
                        ) : (
                          <span className="text-ink break-words">
                            {segments.map((seg, segIdx) =>
                              seg.type === "link" ? (
                                <a
                                  key={segIdx}
                                  href={seg.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-baseline gap-1 text-brand hover:text-brand-hover font-medium underline underline-offset-2 break-all transition-colors"
                                >
                                  <span>{seg.text}</span>
                                  <ExternalLink
                                    className="w-3.5 h-3.5 shrink-0 self-center"
                                    strokeWidth={2}
                                  />
                                </a>
                              ) : (
                                <span key={segIdx}>{seg.text}</span>
                              )
                            )}
                          </span>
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
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 className="text-[36px] leading-[43px] font-bold tracking-[-0.9px] text-ink">
                  Ingredientes
                </h2>

                {checkedIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setCheckedIds(new Set())}
                    aria-label={`Limpar seleção de ${checkedIds.size} ${checkedIds.size === 1 ? "ingrediente" : "ingredientes"}`}
                    className="h-8 px-2.5 mb-1 rounded-lg bg-tint hover:bg-tint/80 text-brand text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer tabular-nums"
                  >
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} />
                    Limpar seleção ({checkedIds.size})
                  </button>
                )}
              </div>

              {/* Barra compacta de cozinha: ajuste dinâmico de porções + conversor */}
              <div className="bg-tint rounded-[12px] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDesiredServings((s) => Math.max(1, s - 1))
                    }
                    disabled={desiredServings <= 1}
                    aria-label="Diminuir rendimento"
                    className="w-8 h-8 rounded-lg bg-surface border border-border-subtle text-brand hover:bg-brand hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Minus className="w-4 h-4" strokeWidth={2.25} />
                  </button>

                  <div className="text-center min-w-[74px]">
                    <p className="text-sm font-bold text-ink tabular-nums leading-tight">
                      {formatYieldLabel(desiredServings, recipe.yield_unit)}
                    </p>
                    {isScaled && (
                      <p className="text-[10px] font-semibold text-brand leading-tight">
                        {formatMultiplier(baseServings, desiredServings)} da
                        receita
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setDesiredServings((s) => Math.min(100, s + 1))
                    }
                    aria-label="Aumentar rendimento"
                    className="w-8 h-8 rounded-lg bg-surface border border-border-subtle text-brand hover:bg-brand hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" strokeWidth={2.25} />
                  </button>

                  {isScaled && (
                    <button
                      type="button"
                      onClick={() => setDesiredServings(baseServings)}
                      aria-label="Voltar ao rendimento original"
                      title="Voltar ao rendimento original"
                      className="w-8 h-8 rounded-lg hover:bg-surface/80 text-ink-muted hover:text-brand flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openConverter(null)}
                  className="h-8 px-2.5 rounded-lg bg-surface border border-border-subtle hover:border-brand/50 text-brand text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5" strokeWidth={2} />
                  Conversor
                </button>
              </div>

              {ingredients.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  Nenhum ingrediente cadastrado.
                </p>
              ) : (
                <ul className="space-y-3">
                  {ingredients.map((ing, idx) => {
                    const checked = checkedIds.has(idx);
                    const prevGroup =
                      idx > 0 ? ingredients[idx - 1].group_name : "";
                    const showGroupHeader =
                      Boolean(ing.group_name?.trim()) &&
                      ing.group_name !== prevGroup;

                    const scaledQty = scaleQuantity(
                      ing.quantity,
                      baseServings,
                      desiredServings
                    );
                    const quickEq = getQuickEquivalence(
                      scaledQty,
                      ing.unit,
                      ing.name
                    );
                    const unitKey = normalizeUnitKey(ing.unit);

                    return (
                      <li key={ing.id ?? idx} className="space-y-2">
                        {showGroupHeader && (
                          <p
                            className={`text-xs font-bold uppercase tracking-wider text-brand ${
                              idx > 0
                                ? "pt-3.5 mt-1 border-t border-border-subtle/70"
                                : "pt-1"
                            }`}
                          >
                            {ing.group_name}
                          </p>
                        )}
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            onClick={() => toggleIngredient(idx)}
                            className="flex-1 flex items-start gap-3 text-left group cursor-pointer"
                          >
                            <span
                              className={`w-[22px] h-[22px] rounded-[4px] border border-brand flex items-center justify-center shrink-0 transition-colors mt-0.5 ${
                                checked
                                  ? "bg-brand text-white"
                                  : "bg-transparent group-hover:bg-tint"
                              }`}
                            >
                              {checked && (
                                <Check
                                  className="w-3.5 h-3.5"
                                  strokeWidth={2.75}
                                />
                              )}
                            </span>

                            <span
                              className={`text-[15px] leading-[22px] font-normal text-ink transition-opacity ${
                                checked ? "line-through opacity-50" : ""
                              }`}
                            >
                              {formatIngredientText(ing, scaledQty)}
                              {ing.note?.trim() && (
                                <span className="text-ink-muted">
                                  {" "}
                                  ({ing.note})
                                </span>
                              )}
                            </span>
                          </button>

                          {quickEq && unitKey && scaledQty && (
                            <button
                              type="button"
                              onClick={() =>
                                openConverter({
                                  amount: scaledQty,
                                  fromUnit: unitKey,
                                  ingredientName: ing.name,
                                })
                              }
                              title="Abrir conversor com este ingrediente"
                              className="shrink-0 mt-0.5 px-2 py-0.5 rounded-full bg-tint/80 hover:bg-tint text-brand text-[11px] font-semibold tabular-nums transition-colors cursor-pointer"
                            >
                              {quickEq}
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Modo de preparo */}
            <section className="space-y-4 md:col-span-7">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-[36px] leading-[43px] font-bold tracking-[-0.9px] text-ink">
                  Modo de preparo
                </h2>

                <button
                  type="button"
                  onClick={() => setQuickTimerOpen((v) => !v)}
                  className="h-8 px-2.5 rounded-lg bg-tint hover:bg-tint/80 text-brand text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Timer className="w-3.5 h-3.5" strokeWidth={2} />+ Timer
                </button>
              </div>

              {quickTimerOpen && (
                <form
                  onSubmit={handleStartCustomTimer}
                  className="bg-tint rounded-xl p-3 flex flex-wrap items-center gap-2"
                >
                  <div className="flex items-center gap-1.5">
                    {[5, 10, 15, 30].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          startTimer(`${recipe.title} (${m} min)`, m * 60);
                          setQuickTimerOpen(false);
                        }}
                        className="h-8 px-2.5 rounded-lg bg-surface border border-border-subtle hover:border-brand text-xs font-semibold text-ink hover:text-brand tabular-nums cursor-pointer"
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 ml-auto">
                    <input
                      type="number"
                      min={1}
                      max={600}
                      value={customMinutes}
                      onChange={(e) => setCustomMinutes(e.target.value)}
                      aria-label="Minutos do timer"
                      className="w-16 h-8 px-2 rounded-lg border border-border-subtle bg-surface text-xs font-semibold text-ink tabular-nums"
                    />
                    <span className="text-xs text-ink-muted">min</span>
                    <button
                      type="submit"
                      className="h-8 px-3 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold cursor-pointer"
                    >
                      Iniciar
                    </button>
                  </div>
                </form>
              )}

              {steps.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  Nenhum passo cadastrado.
                </p>
              ) : (
                <ol className="space-y-5">
                  {steps.map((step) => {
                    const mins = step.timer_seconds
                      ? Math.max(1, Math.round(step.timer_seconds / 60))
                      : 0;
                    const started = justStartedStep === step.step_number;

                    return (
                      <li
                        key={step.id ?? step.step_number}
                        className="space-y-2"
                      >
                        <p className="text-[15px] leading-[23px] font-normal text-ink whitespace-pre-line">
                          {step.instruction}
                        </p>

                        {step.timer_seconds && step.timer_seconds > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleStartStepTimer(
                                step.step_number,
                                step.timer_seconds!
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                              started
                                ? "bg-brand text-white"
                                : "bg-tint hover:bg-brand hover:text-white text-brand"
                            }`}
                          >
                            {started ? (
                              <>
                                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                                Timer iniciado ({mins} min)
                              </>
                            ) : (
                              <>
                                <Timer className="w-3.5 h-3.5" strokeWidth={2} />
                                {mins} min
                                <Play className="w-3 h-3 fill-current ml-0.5" />
                              </>
                            )}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>
        )}
      </div>

      <MeasureConverterDialog
        open={converterOpen}
        onClose={() => setConverterOpen(false)}
        preset={converterPreset}
      />

      <ShareRecipeDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        recipe={recipe}
        desiredServings={desiredServings}
        isOwner={isOwner}
        isOnline={isOnline}
        publicToken={publicToken}
      />
    </article>
  );
}
