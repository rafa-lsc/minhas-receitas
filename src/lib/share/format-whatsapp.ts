import type { Recipe, RecipeIngredient } from "../../types/database";

const COMPACT_UNITS = new Set(["g", "kg", "ml", "l"]);

function formatScaledValue(
  quantity: number | null,
  unit: string,
  baseServings: number,
  desiredServings: number
): string {
  if (quantity === null || !Number.isFinite(quantity)) return "";
  const scaled =
    baseServings > 0 && desiredServings > 0
      ? quantity * (desiredServings / baseServings)
      : quantity;

  const u = unit
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  if (u === "g" || u === "ml") {
    if (scaled >= 10) return String(Math.round(scaled));
    const rounded = Math.round(scaled * 10) / 10;
    return Number.isInteger(rounded)
      ? String(rounded)
      : rounded.toFixed(1).replace(".", ",");
  }

  if (u === "kg" || u === "l") {
    return String(Math.round(scaled * 100) / 100).replace(".", ",");
  }

  const whole = Math.floor(scaled);
  const frac = scaled - whole;
  const fractionMap: Array<[number, string]> = [
    [0.125, "⅛"],
    [0.25, "¼"],
    [0.333, "⅓"],
    [0.5, "½"],
    [0.666, "⅔"],
    [0.75, "¾"],
  ];
  for (const [val, symbol] of fractionMap) {
    if (Math.abs(frac - val) < 0.04) {
      return whole > 0 ? `${whole} ${symbol}` : symbol;
    }
  }
  if (Math.abs(frac) < 0.02) return String(whole);
  return Number(scaled.toFixed(2)).toString().replace(".", ",");
}

export function formatYieldText(
  servings: number,
  yieldUnit?: string | null
): string {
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

export function formatIngredientLineForShare(
  ing: RecipeIngredient,
  baseServings: number,
  desiredServings: number
): string {
  const qtyLabel = formatScaledValue(
    ing.quantity,
    ing.unit,
    baseServings,
    desiredServings
  );
  const unit = ing.unit.trim();
  const name = ing.name.trim();
  const note = ing.note?.trim() ? ` (${ing.note.trim()})` : "";

  if (unit.toLowerCase() === "a gosto") {
    return `${name} a gosto${note}`;
  }
  if (qtyLabel && unit) {
    const measure = COMPACT_UNITS.has(unit.toLowerCase())
      ? `${qtyLabel}${unit}`
      : `${qtyLabel} ${unit}`;
    return `${measure} de ${name}${note}`;
  }
  if (qtyLabel) return `${qtyLabel} ${name}${note}`;
  if (unit) return `${unit} ${name}${note}`;
  return `${name}${note}`;
}

export function formatRecipeForWhatsApp(options: {
  recipe: Recipe;
  desiredServings?: number;
  shareUrl?: string | null;
}): string {
  const { recipe, shareUrl } = options;
  const baseServings = Math.max(1, recipe.servings || 1);
  const desiredServings = Math.max(
    1,
    options.desiredServings ?? baseServings
  );

  const lines: string[] = [];
  lines.push(`*${recipe.title}*`);

  const metaParts: string[] = [];
  if (recipe.prep_time_min) metaParts.push(`⏱ ${recipe.prep_time_min} min`);
  metaParts.push(`🍽 ${formatYieldText(desiredServings, recipe.yield_unit)}`);
  if (recipe.difficulty) metaParts.push(`★ ${recipe.difficulty}/5`);
  lines.push(metaParts.join(" · "));

  if (recipe.description?.trim()) {
    lines.push("");
    lines.push(`_${recipe.description.trim()}_`);
  }

  const ingredients = [...(recipe.recipe_ingredients ?? [])].sort(
    (a, b) => a.position - b.position
  );
  if (ingredients.length > 0) {
    lines.push("");
    lines.push("*Ingredientes:*");
    let lastGroup = "";
    for (const ing of ingredients) {
      const grp = ing.group_name?.trim() ?? "";
      if (grp && grp !== lastGroup) {
        lines.push(`_${grp}:_`);
        lastGroup = grp;
      }
      lines.push(
        `• ${formatIngredientLineForShare(ing, baseServings, desiredServings)}`
      );
    }
  }

  const steps = [...(recipe.recipe_steps ?? [])].sort(
    (a, b) => a.step_number - b.step_number
  );
  if (steps.length > 0) {
    lines.push("");
    lines.push("*Modo de preparo:*");
    steps.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step.instruction.trim()}`);
    });
  }

  if (shareUrl) {
    lines.push("");
    lines.push(`Ver receita interativa: ${shareUrl}`);
  }

  return lines.join("\n");
}
