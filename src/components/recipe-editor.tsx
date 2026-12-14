"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ClipboardPaste,
  Plus,
  Trash2,
  ImagePlus,
  Save,
  Sparkles,
  Clock,
  Star,
  Link2,
  Layers,
  X,
} from "lucide-react";
import type { RecipeFormInput, RecipeIngredient, RecipeStep } from "@/types/database";
import {
  parseFreeTextRecipe,
  parseQuantityAndUnit,
  formatQuantityAndUnitInput,
} from "@/lib/parser/recipe-parser";
import { compressImageToWebP } from "@/lib/image/compress-webp";
import { createClient, getCoverPublicUrl } from "@/lib/supabase/client";
import { useNetworkStatus } from "@/components/network-status-provider";
import { queryKeys } from "@/lib/queries/app-queries";

interface RecipeEditorProps {
  mode: "create" | "edit";
  recipeId?: string;
  initialMode?: "manual" | "paste";
  initialData?: RecipeFormInput;
}

interface EditableIngredient extends RecipeIngredient {
  amountText: string;
}

interface EditableIngredientGroup {
  id: string;
  name: string;
  items: EditableIngredient[];
}

interface EditableRecipeForm extends Omit<RecipeFormInput, "ingredients"> {
  ingredientGroups: EditableIngredientGroup[];
}

const SECTION_SUGGESTIONS = [
  "Massa",
  "Recheio",
  "Cobertura",
  "Molho",
  "Calda",
  "Montagem",
];

const EMPTY_INGREDIENT = (position: number): EditableIngredient => ({
  position,
  group_name: "",
  quantity: null,
  unit: "",
  name: "",
  note: "",
  amountText: "",
});

function toEditableIngredient(ing: RecipeIngredient): EditableIngredient {
  return {
    ...ing,
    amountText: formatQuantityAndUnitInput(ing.quantity, ing.unit),
  };
}

function groupIngredients(
  ingredients: RecipeIngredient[]
): EditableIngredientGroup[] {
  if (ingredients.length === 0) {
    return [{ id: "grp-0", name: "", items: [EMPTY_INGREDIENT(0)] }];
  }

  const groups: EditableIngredientGroup[] = [];
  for (const ing of ingredients) {
    const groupName = (ing.group_name ?? "").trim();
    const editable = toEditableIngredient(ing);
    const last = groups[groups.length - 1];
    if (last && last.name === groupName) {
      last.items.push(editable);
    } else {
      groups.push({
        id: `grp-${groups.length}`,
        name: groupName,
        items: [editable],
      });
    }
  }
  return groups;
}

function toEditableForm(data?: RecipeFormInput): EditableRecipeForm {
  if (!data) {
    return {
      ...DEFAULT_FORM,
      ingredientGroups: groupIngredients([]),
    };
  }
  return {
    ...data,
    ingredientGroups: groupIngredients(data.ingredients),
  };
}

const EMPTY_STEP = (stepNumber: number): RecipeStep => ({
  step_number: stepNumber,
  instruction: "",
  timer_seconds: null,
});

const DEFAULT_FORM: RecipeFormInput = {
  title: "",
  description: "",
  servings: 4,
  yield_unit: "porções",
  prep_time_min: null,
  difficulty: null,
  reference_urls: [],
  tags: [],
  cover_image_path: null,
  ingredients: [EMPTY_INGREDIENT(0)],
  steps: [EMPTY_STEP(1)],
};

export function RecipeEditor({
  mode,
  recipeId,
  initialMode = "manual",
  initialData,
}: RecipeEditorProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isOnline } = useNetworkStatus();
  const [tab, setTab] = useState<"manual" | "paste">(initialMode);
  const [pasteText, setPasteText] = useState("");
  const [form, setForm] = useState<EditableRecipeForm>(() =>
    toEditableForm(initialData)
  );
  const [showSingleSectionHeader, setShowSingleSectionHeader] = useState(() => {
    const groups = groupIngredients(initialData?.ingredients ?? []);
    return groups.length === 1 && groups[0].name.trim().length > 0;
  });
  const [autoFocusGroupId, setAutoFocusGroupId] = useState<string | null>(null);
  const groupIdCounterRef = useRef(100);
  const [tagsText, setTagsText] = useState((initialData?.tags ?? []).join(", "));
  const [referencesText, setReferencesText] = useState(
    (initialData?.reference_urls ?? []).join("\n")
  );
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const coverUrl = getCoverPublicUrl(form.cover_image_path);

  function handleParsePaste() {
    if (!pasteText.trim()) return;
    const parsed = parseFreeTextRecipe(pasteText);
    const parsedGroups = groupIngredients(parsed.ingredients);
    setForm((prev) => ({
      ...parsed,
      cover_image_path: prev.cover_image_path,
      ingredientGroups: parsedGroups,
      steps: parsed.steps.length > 0 ? parsed.steps : [EMPTY_STEP(1)],
    }));
    setShowSingleSectionHeader(
      parsedGroups.length === 1 && parsedGroups[0].name.trim().length > 0
    );
    setAutoFocusGroupId(null);
    setTab("manual");
  }

  const hasSections =
    form.ingredientGroups.length > 1 || showSingleSectionHeader;

  function handleAddSection() {
    groupIdCounterRef.current += 1;
    const newId = `grp-new-${groupIdCounterRef.current}`;
    setForm((prev) => ({
      ...prev,
      ingredientGroups: [
        ...prev.ingredientGroups,
        { id: newId, name: "", items: [EMPTY_INGREDIENT(0)] },
      ],
    }));
    setAutoFocusGroupId(newId);
  }

  function handleRenameSection(groupIdx: number, name: string) {
    setForm((prev) => {
      const nextGroups = [...prev.ingredientGroups];
      nextGroups[groupIdx] = { ...nextGroups[groupIdx], name };
      return { ...prev, ingredientGroups: nextGroups };
    });
  }

  function handleRemoveSection(groupIdx: number) {
    const target = form.ingredientGroups[groupIdx];
    if (!target) return;

    if (form.ingredientGroups.length === 1) {
      setForm((prev) => ({
        ...prev,
        ingredientGroups: [{ ...prev.ingredientGroups[0], name: "" }],
      }));
      setShowSingleSectionHeader(false);
      return;
    }

    const hasFilledItems = target.items.some(
      (item) => item.name.trim().length > 0 || item.amountText.trim().length > 0
    );
    if (
      hasFilledItems &&
      !confirm(
        `Remover a seção "${target.name.trim() || `Seção ${groupIdx + 1}`}" e seus ingredientes?`
      )
    ) {
      return;
    }

    const nextGroups = form.ingredientGroups.filter((_, i) => i !== groupIdx);
    setForm((prev) => ({ ...prev, ingredientGroups: nextGroups }));
    if (nextGroups.length === 1 && !nextGroups[0].name.trim()) {
      setShowSingleSectionHeader(false);
    }
  }

  function handleAddIngredientToGroup(groupIdx: number) {
    setForm((prev) => {
      const nextGroups = [...prev.ingredientGroups];
      const group = nextGroups[groupIdx];
      nextGroups[groupIdx] = {
        ...group,
        items: [...group.items, EMPTY_INGREDIENT(group.items.length)],
      };
      return { ...prev, ingredientGroups: nextGroups };
    });
  }

  function handleUpdateIngredient(
    groupIdx: number,
    itemIdx: number,
    patch: Partial<EditableIngredient>
  ) {
    setForm((prev) => {
      const nextGroups = [...prev.ingredientGroups];
      const group = nextGroups[groupIdx];
      const nextItems = [...group.items];
      nextItems[itemIdx] = { ...nextItems[itemIdx], ...patch };
      nextGroups[groupIdx] = { ...group, items: nextItems };
      return { ...prev, ingredientGroups: nextGroups };
    });
  }

  function handleRemoveIngredient(groupIdx: number, itemIdx: number) {
    setForm((prev) => {
      const nextGroups = [...prev.ingredientGroups];
      const group = nextGroups[groupIdx];
      const nextItems = group.items.filter((_, i) => i !== itemIdx);
      nextGroups[groupIdx] = {
        ...group,
        items: nextItems.length > 0 ? nextItems : [EMPTY_INGREDIENT(0)],
      };
      return { ...prev, ingredientGroups: nextGroups };
    });
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    setError(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Faça login para enviar imagens.");

      const webpBlob = await compressImageToWebP(file);
      const filePath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;

      const { error: uploadError } = await supabase.storage
        .from("recipe-covers")
        .upload(filePath, webpBlob, {
          contentType: "image/webp",
          upsert: false,
        });

      if (uploadError) throw uploadError;
      setForm((prev) => ({ ...prev, cover_image_path: filePath }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar foto de capa.");
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Dê um título para a sua receita.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Sessão expirada. Faça login novamente.");

      const parsedTags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const parsedReferences = referencesText
        .split(/\r?\n/)
        .map((u) => u.trim())
        .filter(Boolean);

      const yieldUnit = form.yield_unit.trim() || "porções";

      let targetRecipeId = recipeId;

      if (mode === "create") {
        const { data, error: insertError } = await supabase
          .from("recipes")
          .insert({
            owner_id: user.id,
            title: form.title.trim(),
            description: form.description.trim(),
            servings: Math.max(1, Number(form.servings) || 1),
            yield_unit: yieldUnit,
            prep_time_min: form.prep_time_min ? Number(form.prep_time_min) : null,
            difficulty: form.difficulty,
            reference_urls: parsedReferences,
            tags: parsedTags,
            cover_image_path: form.cover_image_path,
          })
          .select("id")
          .single();

        if (insertError || !data) throw insertError ?? new Error("Erro ao criar receita.");
        targetRecipeId = data.id;
      } else if (targetRecipeId) {
        const { error: updateError } = await supabase
          .from("recipes")
          .update({
            title: form.title.trim(),
            description: form.description.trim(),
            servings: Math.max(1, Number(form.servings) || 1),
            yield_unit: yieldUnit,
            prep_time_min: form.prep_time_min ? Number(form.prep_time_min) : null,
            difficulty: form.difficulty,
            reference_urls: parsedReferences,
            tags: parsedTags,
            cover_image_path: form.cover_image_path,
          })
          .eq("id", targetRecipeId);

        if (updateError) throw updateError;

        // Replace ingredients and steps cleanly
        await supabase.from("recipe_ingredients").delete().eq("recipe_id", targetRecipeId);
        await supabase.from("recipe_steps").delete().eq("recipe_id", targetRecipeId);
      }

      if (!targetRecipeId) throw new Error("ID da receita não encontrado.");

      let position = 0;
      const validIngredients = form.ingredientGroups.flatMap((group) => {
        const groupName = hasSections ? group.name.trim() : "";
        return group.items
          .filter((i) => i.name.trim().length > 0)
          .map((ing) => {
            const { quantity, unit } = parseQuantityAndUnit(ing.amountText);
            return {
              recipe_id: targetRecipeId,
              position: position++,
              group_name: groupName,
              quantity,
              unit,
              name: ing.name.trim(),
              note: ing.note.trim(),
            };
          });
      });

      if (validIngredients.length > 0) {
        const { error: ingErr } = await supabase
          .from("recipe_ingredients")
          .insert(validIngredients);
        if (ingErr) throw ingErr;
      }

      const validSteps = form.steps
        .filter((s) => s.instruction.trim().length > 0)
        .map((st, idx) => ({
          recipe_id: targetRecipeId,
          step_number: idx + 1,
          instruction: st.instruction.trim(),
          timer_seconds: st.timer_seconds && st.timer_seconds > 0 ? st.timer_seconds : null,
        }));

      if (validSteps.length > 0) {
        const { error: stepErr } = await supabase
          .from("recipe_steps")
          .insert(validSteps);
        if (stepErr) throw stepErr;
      }

      void queryClient.invalidateQueries({ queryKey: queryKeys.recipes() });
      router.push(`/receitas/${targetRecipeId}`);
      router.refresh();
    } catch (err) {
      console.error("Erro ao salvar receita:", err);
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : "Não foi possível salvar a receita.";
      setError(message);
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-12 space-y-6">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3">
        <Link
          href={mode === "edit" && recipeId ? `/receitas/${recipeId}` : "/"}
          className="min-w-11 min-h-11 -ml-2 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
          aria-label="Voltar"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
        </Link>
        <h1 className="font-display text-xl sm:text-2xl font-semibold text-ink flex-1">
          {mode === "create" ? "Nova receita" : "Editar receita"}
        </h1>
      </header>

      {/* Mode Switcher (only on create) */}
      {mode === "create" && (
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-subtle border border-border-subtle">
          <button
            type="button"
            onClick={() => setTab("manual")}
            className={`min-h-11 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              tab === "manual"
                ? "bg-surface text-ink shadow-2xs"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Formulário estruturado
          </button>
          <button
            type="button"
            onClick={() => setTab("paste")}
            className={`min-h-11 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              tab === "paste"
                ? "bg-surface text-brand shadow-2xs"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <ClipboardPaste className="w-4 h-4" />
            Colar texto livre
          </button>
        </div>
      )}

      {/* Paste Free-Text Panel */}
      {tab === "paste" ? (
        <section className="bg-surface border border-border-subtle rounded-2xl p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-ink">
              Cole sua receita do bloco de notas
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted">
              Reconhecemos automaticamente título, porções, medidas (frações, xícaras, colheres, g/ml) e tempos de timer nos passos. Você poderá revisar tudo antes de salvar.
            </p>
          </div>

          <textarea
            rows={12}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={`Exemplo:\nBolo de Cenoura\nRende 8 porções\nTempo: 45 min\n\nIngredientes:\n- 3 cenouras médias\n- 1/2 xícara de óleo\n- 2 xícaras de farinha de trigo\n\nModo de preparo:\n1. Bata no liquidificador por 3 minutos.\n2. Asse em forno a 180°C por 40 min.`}
            className="w-full p-3.5 rounded-xl border border-border-subtle bg-canvas text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-brand/40"
          />

          <button
            type="button"
            onClick={handleParsePaste}
            disabled={!pasteText.trim()}
            className="w-full min-h-12 px-5 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            Estruturar receita e revisar
          </button>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Cover Photo + Basic Metadata */}
          <section className="bg-surface border border-border-subtle rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <label className="w-full sm:w-40 aspect-[16/10] sm:aspect-square rounded-2xl border border-dashed border-border-subtle bg-canvas hover:bg-subtle flex flex-col items-center justify-center gap-1.5 text-ink-muted cursor-pointer overflow-hidden relative shrink-0 transition-colors">
                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt="Capa da receita"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <ImagePlus className="w-6 h-6 text-brand" strokeWidth={1.75} />
                    <span className="text-xs font-medium text-center px-2">
                      {uploadingCover ? "Comprimindo..." : "Foto de capa (opcional)"}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  disabled={uploadingCover}
                  className="sr-only"
                />
              </label>

              <div className="flex-1 w-full space-y-3.5">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink-muted">Título *</span>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ex: Risoto de Limão Siciliano"
                    className="w-full min-h-11 px-3.5 rounded-xl border border-border-subtle bg-canvas text-ink font-bold text-lg focus:outline-none focus:ring-2 focus:ring-brand/40"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink-muted">Descrição</span>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Ex: Clássico da confeitaria francesa, fácil de fazer..."
                    className="w-full p-3 rounded-xl border border-border-subtle bg-canvas text-ink text-sm italic placeholder:not-italic focus:outline-none focus:ring-2 focus:ring-brand/40"
                  />
                </label>

                <div className="grid grid-cols-3 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-ink-muted">Rendimento</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={form.servings}
                      onChange={(e) =>
                        setForm({ ...form, servings: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-full min-h-11 px-3 rounded-xl border border-border-subtle bg-canvas text-ink text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand/40"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-ink-muted">Unidade</span>
                    <input
                      type="text"
                      list="yield-unit-suggestions"
                      value={form.yield_unit}
                      onChange={(e) => setForm({ ...form, yield_unit: e.target.value })}
                      placeholder="porções"
                      className="w-full min-h-11 px-3 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
                    />
                    <datalist id="yield-unit-suggestions">
                      <option value="porções" />
                      <option value="unidades" />
                      <option value="fatias" />
                      <option value="pratos" />
                      <option value="copos" />
                    </datalist>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-ink-muted">Tempo (min)</span>
                    <input
                      type="number"
                      min={0}
                      value={form.prep_time_min ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          prep_time_min: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="Ex: 20"
                      className="w-full min-h-11 px-3 rounded-xl border border-border-subtle bg-canvas text-ink text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand/40"
                    />
                  </label>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-medium text-ink-muted">
                    Dificuldade (opcional)
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((level) => {
                      const active = (form.difficulty ?? 0) >= level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              difficulty: form.difficulty === level ? null : level,
                            })
                          }
                          aria-label={`Dificuldade ${level} de 5`}
                          aria-pressed={active}
                          className="w-9 h-9 rounded-lg bg-tint/60 hover:bg-tint flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              active ? "fill-brand text-brand" : "text-brand/45"
                            }`}
                            strokeWidth={1.75}
                          />
                        </button>
                      );
                    })}
                    {form.difficulty && (
                      <span className="text-xs font-medium text-ink-muted ml-1.5 tabular-nums">
                        {form.difficulty}/5
                      </span>
                    )}
                  </div>
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink-muted">
                    Categoria e tags (separadas por vírgula — a 1ª aparece no topo)
                  </span>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="Ex: Sobremesas, Chocolate, Rápido"
                    className="w-full min-h-11 px-3.5 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Ingredients */}
          <section className="bg-surface border border-border-subtle rounded-2xl p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Ingredientes</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddSection}
                  className="min-h-9 px-3 rounded-lg bg-tint/70 hover:bg-tint text-xs font-semibold text-brand inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  + Seção
                </button>
                {!hasSections && (
                  <button
                    type="button"
                    onClick={() => handleAddIngredientToGroup(0)}
                    className="min-h-9 px-3 rounded-lg bg-subtle hover:bg-border-subtle/60 text-xs font-semibold text-ink inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar
                  </button>
                )}
              </div>
            </div>

            {!hasSections ? (
              <div className="space-y-2.5">
                {form.ingredientGroups[0].items.map((ing, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center bg-canvas p-2.5 rounded-xl border border-border-subtle"
                  >
                    <input
                      type="text"
                      aria-label="Ingrediente"
                      placeholder="Nome do ingrediente"
                      value={ing.name}
                      onChange={(e) =>
                        handleUpdateIngredient(0, idx, { name: e.target.value })
                      }
                      className="col-span-7 min-h-10 px-2.5 rounded-lg border border-border-subtle bg-surface text-sm"
                    />
                    <input
                      type="text"
                      aria-label="Quantidade"
                      placeholder="Qtd (ex: 200g, 2 xíc)"
                      value={ing.amountText}
                      onChange={(e) => {
                        const amountText = e.target.value;
                        const { quantity, unit } = parseQuantityAndUnit(amountText);
                        handleUpdateIngredient(0, idx, { amountText, quantity, unit });
                      }}
                      className="col-span-4 min-h-10 px-2.5 rounded-lg border border-border-subtle bg-surface text-sm tabular-nums"
                    />
                    <button
                      type="button"
                      aria-label="Remover ingrediente"
                      onClick={() => handleRemoveIngredient(0, idx)}
                      className="col-span-1 min-h-10 rounded-lg flex items-center justify-center text-ink-muted hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {form.ingredientGroups.map((group, groupIdx) => {
                  const usedNames = new Set(
                    form.ingredientGroups
                      .filter((_, i) => i !== groupIdx)
                      .map((g) => g.name.trim().toLowerCase())
                      .filter(Boolean)
                  );
                  const availableSuggestions = SECTION_SUGGESTIONS.filter(
                    (s) => !usedNames.has(s.toLowerCase())
                  );

                  return (
                    <div
                      key={group.id}
                      className="rounded-xl border border-border-subtle bg-tint/25 p-3 space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          autoFocus={autoFocusGroupId === group.id}
                          aria-label={`Nome da seção ${groupIdx + 1}`}
                          placeholder={
                            groupIdx === 0
                              ? "Nome da seção (ex: Massa — opcional)"
                              : "Nome da seção (ex: Recheio, Cobertura)"
                          }
                          value={group.name}
                          onChange={(e) =>
                            handleRenameSection(groupIdx, e.target.value)
                          }
                          className="flex-1 min-h-9 px-3 rounded-lg border border-border-subtle bg-surface text-sm font-semibold text-brand placeholder:font-normal placeholder:text-ink-muted/80 focus:outline-none focus:ring-2 focus:ring-brand/40"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSection(groupIdx)}
                          aria-label={
                            form.ingredientGroups.length === 1
                              ? "Remover título da seção"
                              : "Remover seção"
                          }
                          title={
                            form.ingredientGroups.length === 1
                              ? "Voltar para lista simples"
                              : "Remover seção"
                          }
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-danger hover:bg-surface/80 transition-colors cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {!group.name.trim() && availableSuggestions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {availableSuggestions.map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() =>
                                handleRenameSection(groupIdx, suggestion)
                              }
                              className="px-2.5 py-1 rounded-full bg-surface border border-border-subtle hover:border-brand/50 hover:text-brand text-[11px] font-semibold text-ink-muted transition-colors cursor-pointer"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="space-y-2">
                        {group.items.map((ing, idx) => (
                          <div
                            key={idx}
                            className="grid grid-cols-12 gap-2 items-center bg-canvas p-2.5 rounded-xl border border-border-subtle"
                          >
                            <input
                              type="text"
                              aria-label="Ingrediente"
                              placeholder="Nome do ingrediente"
                              value={ing.name}
                              onChange={(e) =>
                                handleUpdateIngredient(groupIdx, idx, {
                                  name: e.target.value,
                                })
                              }
                              className="col-span-7 min-h-10 px-2.5 rounded-lg border border-border-subtle bg-surface text-sm"
                            />
                            <input
                              type="text"
                              aria-label="Quantidade"
                              placeholder="Qtd (ex: 200g, 2 xíc)"
                              value={ing.amountText}
                              onChange={(e) => {
                                const amountText = e.target.value;
                                const { quantity, unit } =
                                  parseQuantityAndUnit(amountText);
                                handleUpdateIngredient(groupIdx, idx, {
                                  amountText,
                                  quantity,
                                  unit,
                                });
                              }}
                              className="col-span-4 min-h-10 px-2.5 rounded-lg border border-border-subtle bg-surface text-sm tabular-nums"
                            />
                            <button
                              type="button"
                              aria-label="Remover ingrediente"
                              onClick={() =>
                                handleRemoveIngredient(groupIdx, idx)
                              }
                              className="col-span-1 min-h-10 rounded-lg flex items-center justify-center text-ink-muted hover:text-danger cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddIngredientToGroup(groupIdx)}
                        className="min-h-8 px-2.5 rounded-lg bg-surface border border-border-subtle hover:border-brand/40 text-xs font-semibold text-ink inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-brand" />
                        Adicionar ingrediente
                        {group.name.trim() ? ` em ${group.name.trim()}` : ""}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Steps */}
          <section className="bg-surface border border-border-subtle rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Modo de preparo</h2>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    steps: [...form.steps, EMPTY_STEP(form.steps.length + 1)],
                  })
                }
                className="min-h-9 px-3 rounded-lg bg-subtle hover:bg-border-subtle/60 text-xs font-semibold text-ink inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Passo
              </button>
            </div>

            <div className="space-y-3">
              {form.steps.map((step, idx) => (
                <div
                  key={idx}
                  className="bg-canvas p-3 rounded-xl border border-border-subtle space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-6 h-6 rounded-full bg-tint text-brand text-xs font-bold flex items-center justify-center tabular-nums">
                      {idx + 1}
                    </span>

                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                        <Clock className="w-3.5 h-3.5 text-brand" />
                        <input
                          type="number"
                          min={0}
                          placeholder="Timer (min)"
                          value={step.timer_seconds ? Math.round(step.timer_seconds / 60) : ""}
                          onChange={(e) => {
                            const next = [...form.steps];
                            const mins = Number(e.target.value);
                            next[idx] = {
                              ...step,
                              timer_seconds: mins > 0 ? mins * 60 : null,
                            };
                            setForm({ ...form, steps: next });
                          }}
                          className="w-24 min-h-8 px-2 rounded-lg border border-border-subtle bg-surface text-xs tabular-nums text-ink"
                        />
                      </label>

                      <button
                        type="button"
                        aria-label="Remover passo"
                        onClick={() => {
                          const next = form.steps.filter((_, i) => i !== idx);
                          setForm({
                            ...form,
                            steps: next.length > 0 ? next : [EMPTY_STEP(1)],
                          });
                        }}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-muted hover:text-danger cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Descreva este passo..."
                    value={step.instruction}
                    onChange={(e) => {
                      const next = [...form.steps];
                      next[idx] = { ...step, instruction: e.target.value };
                      setForm({ ...form, steps: next });
                    }}
                    className="w-full p-2.5 rounded-lg border border-border-subtle bg-surface text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/40"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* References */}
          <section className="bg-surface border border-border-subtle rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-brand" strokeWidth={1.75} />
              <h2 className="font-display text-lg font-semibold text-ink">
                Referências (opcional)
              </h2>
            </div>
            <p className="text-xs text-ink-muted">
              Cole links de inspiração ou vídeos (um link por linha).
            </p>
            <textarea
              rows={3}
              value={referencesText}
              onChange={(e) => setReferencesText(e.target.value)}
              placeholder={`https://www.exemplo.com/receita-original\nhttps://youtu.be/...`}
              className="w-full p-3 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </section>

          {error && (
            <p className="text-sm rounded-xl px-4 py-3 bg-danger/10 text-danger">
              {error}
            </p>
          )}

          {!isOnline && (
            <p className="text-xs rounded-xl px-4 py-3 bg-tint text-ink font-medium">
              Você está sem conexão. Conecte-se à internet para salvar alterações.
            </p>
          )}

          <button
            type="submit"
            disabled={saving || uploadingCover || !isOnline}
            className="w-full min-h-12 px-5 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-xs"
          >
            <Save className="w-4 h-4" />
            {saving ? "Salvando..." : "Salvar receita"}
          </button>
        </form>
      )}
    </div>
  );
}
