export type MeasureUnitKey =
  | "xicara"
  | "colher_sopa"
  | "colher_sobremesa"
  | "colher_cha"
  | "colher_cafe"
  | "copo"
  | "ml"
  | "l"
  | "g"
  | "kg";

export interface MeasureUnitDef {
  key: MeasureUnitKey;
  label: string;
  shortLabel: string;
  kind: "volume" | "weight";
  /** Milliliters per 1 unit (for volume) or grams per 1 unit (for weight) */
  baseFactor: number;
  household?: boolean;
}

export const MEASURE_UNITS: MeasureUnitDef[] = [
  { key: "xicara", label: "Xícara (240 ml)", shortLabel: "xíc", kind: "volume", baseFactor: 240, household: true },
  { key: "colher_sopa", label: "Colher de sopa (15 ml)", shortLabel: "c. sopa", kind: "volume", baseFactor: 15, household: true },
  { key: "colher_sobremesa", label: "Colher de sobremesa (10 ml)", shortLabel: "c. sobr.", kind: "volume", baseFactor: 10, household: true },
  { key: "colher_cha", label: "Colher de chá (5 ml)", shortLabel: "c. chá", kind: "volume", baseFactor: 5, household: true },
  { key: "colher_cafe", label: "Colher de café (2,5 ml)", shortLabel: "c. café", kind: "volume", baseFactor: 2.5, household: true },
  { key: "copo", label: "Copo americano (190 ml)", shortLabel: "copo", kind: "volume", baseFactor: 190, household: true },
  { key: "ml", label: "Mililitro (ml)", shortLabel: "ml", kind: "volume", baseFactor: 1 },
  { key: "l", label: "Litro (l)", shortLabel: "l", kind: "volume", baseFactor: 1000 },
  { key: "g", label: "Grama (g)", shortLabel: "g", kind: "weight", baseFactor: 1 },
  { key: "kg", label: "Quilograma (kg)", shortLabel: "kg", kind: "weight", baseFactor: 1000 },
];

const UNIT_MAP = new Map<MeasureUnitKey, MeasureUnitDef>(
  MEASURE_UNITS.map((u) => [u.key, u])
);

export interface IngredientDensity {
  id: string;
  label: string;
  /** Grams per standard 240 ml Brazilian cup */
  gramsPerCup: number;
  keywords: string[];
}

export const INGREDIENT_DENSITIES: IngredientDensity[] = [
  { id: "farinha_trigo", label: "Farinha de trigo", gramsPerCup: 120, keywords: ["farinha de trigo", "farinha branca", "trigo"] },
  { id: "farinha_aveia", label: "Farinha de aveia", gramsPerCup: 105, keywords: ["farinha de aveia"] },
  { id: "farinha_rosca", label: "Farinha de rosca", gramsPerCup: 110, keywords: ["farinha de rosca"] },
  { id: "farinha_amendoas", label: "Farinha de amêndoas", gramsPerCup: 100, keywords: ["farinha de amendoa", "farinha de amendoas"] },
  { id: "acucar_mascavo", label: "Açúcar mascavo", gramsPerCup: 150, keywords: ["acucar mascavo", "mascavo"] },
  { id: "acucar_confeiteiro", label: "Açúcar de confeiteiro", gramsPerCup: 120, keywords: ["acucar de confeiteiro", "acucar impalpavel", "glaçucar", "glacucar"] },
  { id: "acucar_cristal", label: "Açúcar cristal", gramsPerCup: 200, keywords: ["acucar cristal", "demerara"] },
  { id: "acucar_refinado", label: "Açúcar refinado", gramsPerCup: 180, keywords: ["acucar refinado", "acucar"] },
  { id: "manteiga", label: "Manteiga / Margarina", gramsPerCup: 200, keywords: ["manteiga", "margarina"] },
  { id: "oleo", label: "Óleo / Azeite", gramsPerCup: 220, keywords: ["oleo", "azeite"] },
  { id: "leite_condensado", label: "Leite condensado", gramsPerCup: 315, keywords: ["leite condensado"] },
  { id: "creme_leite", label: "Creme de leite", gramsPerCup: 240, keywords: ["creme de leite", "nata"] },
  { id: "leite_po", label: "Leite em pó", gramsPerCup: 110, keywords: ["leite em po", "leite ninho"] },
  { id: "leite", label: "Leite / Água", gramsPerCup: 240, keywords: ["leite", "agua", "caldo", "suco"] },
  { id: "mel", label: "Mel / Melado", gramsPerCup: 340, keywords: ["mel", "melado", "glucose"] },
  { id: "arroz", label: "Arroz cru", gramsPerCup: 190, keywords: ["arroz"] },
  { id: "aveia", label: "Aveia em flocos", gramsPerCup: 90, keywords: ["aveia"] },
  { id: "cacau", label: "Cacau / Chocolate em pó", gramsPerCup: 90, keywords: ["cacau", "chocolate em po", "achocolatado"] },
  { id: "chocolate_picado", label: "Chocolate picado / Gotas", gramsPerCup: 170, keywords: ["chocolate", "gotas de chocolate"] },
  { id: "amido", label: "Amido de milho (Maizena)", gramsPerCup: 120, keywords: ["amido de milho", "maizena", "maisena"] },
  { id: "fermento", label: "Fermento químico", gramsPerCup: 160, keywords: ["fermento"] },
  { id: "sal", label: "Sal", gramsPerCup: 280, keywords: ["sal"] },
  { id: "queijo_ralado", label: "Queijo ralado", gramsPerCup: 100, keywords: ["queijo ralado", "parmesao"] },
  { id: "coco_ralado", label: "Coco ralado", gramsPerCup: 80, keywords: ["coco ralado"] },
  { id: "fuba", label: "Fubá", gramsPerCup: 130, keywords: ["fuba"] },
  { id: "polvilho", label: "Polvilho", gramsPerCup: 140, keywords: ["polvilho", "tapioca"] },
  { id: "cafe", label: "Café em pó", gramsPerCup: 90, keywords: ["cafe em po", "cafe"] },
];

export function stripAccents(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function findIngredientDensity(
  ingredientName: string
): IngredientDensity | null {
  const normalized = stripAccents(ingredientName);
  if (!normalized) return null;

  let bestMatch: { density: IngredientDensity; score: number } | null = null;

  for (const density of INGREDIENT_DENSITIES) {
    for (const kw of density.keywords) {
      const normalizedKw = stripAccents(kw);
      if (normalized.includes(normalizedKw)) {
        const score = normalizedKw.length;
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { density, score };
        }
      }
    }
  }

  return bestMatch?.density ?? null;
}

export function normalizeUnitKey(rawUnit: string): MeasureUnitKey | null {
  const u = stripAccents(rawUnit).replace(/\./g, "").replace(/\s+/g, " ").trim();
  if (!u) return null;

  if (/^(?:xicara|xicaras|xic)$/.test(u) || u.startsWith("xicara")) return "xicara";
  if (/^(?:colher(?:es)?\s+de\s+sopa|c\s+sopa|cs|c\s*s)$/.test(u)) return "colher_sopa";
  if (/^(?:colher(?:es)?\s+de\s+sobremesa|c\s+sobr)$/.test(u)) return "colher_sobremesa";
  if (/^(?:colher(?:es)?\s+de\s+cha|c\s+cha|cc|c\s*c)$/.test(u)) return "colher_cha";
  if (/^(?:colher(?:es)?\s+de\s+cafe|c\s+cafe)$/.test(u)) return "colher_cafe";
  if (/^(?:copo|copos)$/.test(u)) return "copo";
  if (/^(?:ml|mililitro|mililitros)$/.test(u)) return "ml";
  if (/^(?:l|litro|litros)$/.test(u)) return "l";
  if (/^(?:g|gr|grama|gramas)$/.test(u)) return "g";
  if (/^(?:kg|quilo|quilos|quilograma|quilogramas)$/.test(u)) return "kg";

  return null;
}

export function scaleQuantity(
  quantity: number | null,
  baseServings: number,
  desiredServings: number
): number | null {
  if (quantity === null || !Number.isFinite(quantity)) return null;
  if (baseServings <= 0 || desiredServings <= 0) return quantity;
  return quantity * (desiredServings / baseServings);
}

export function formatMetricNumber(value: number, unit: string): string {
  const u = stripAccents(unit);
  if (u === "g" || u === "ml") {
    if (value >= 10) return String(Math.round(value));
    const rounded = Math.round(value * 10) / 10;
    return Number.isInteger(rounded)
      ? String(rounded)
      : rounded.toFixed(1).replace(".", ",");
  }

  // kg or l
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace(".", ",");
}

function formatFraction(quantity: number | null): string {
  if (quantity === null || !Number.isFinite(quantity)) return "";

  const whole = Math.floor(quantity);
  const frac = quantity - whole;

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
  return Number(quantity.toFixed(2)).toString().replace(".", ",");
}

export function formatScaledQuantity(
  quantity: number | null,
  unit: string
): string {
  if (quantity === null || !Number.isFinite(quantity)) return "";
  const u = stripAccents(unit);
  if (u === "g" || u === "ml" || u === "kg" || u === "l") {
    return formatMetricNumber(quantity, u);
  }
  return formatFraction(quantity);
}

export interface ConversionResult {
  value: number;
  formatted: string;
  targetUnit: MeasureUnitDef;
  approximate: boolean;
  densityUsed: IngredientDensity | null;
}

export function convertMeasure(
  amount: number,
  fromKey: MeasureUnitKey,
  toKey: MeasureUnitKey,
  ingredientNameOrDensity?: string | IngredientDensity | null
): ConversionResult | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const from = UNIT_MAP.get(fromKey);
  const to = UNIT_MAP.get(toKey);
  if (!from || !to) return null;

  // Same dimension (volume -> volume OR weight -> weight)
  if (from.kind === to.kind) {
    const value = (amount * from.baseFactor) / to.baseFactor;
    return {
      value,
      formatted: formatScaledQuantity(value, to.key === "ml" || to.key === "l" || to.key === "g" || to.key === "kg" ? to.key : "xicara"),
      targetUnit: to,
      approximate: false,
      densityUsed: null,
    };
  }

  // Cross-dimension (volume <-> weight) requires density
  const density =
    typeof ingredientNameOrDensity === "string"
      ? findIngredientDensity(ingredientNameOrDensity)
      : ingredientNameOrDensity ?? null;

  if (!density) return null;

  const gramsPerMl = density.gramsPerCup / 240;

  let value: number;
  if (from.kind === "volume" && to.kind === "weight") {
    const ml = amount * from.baseFactor;
    const grams = ml * gramsPerMl;
    value = grams / to.baseFactor;
  } else {
    const grams = amount * from.baseFactor;
    const ml = grams / gramsPerMl;
    value = ml / to.baseFactor;
  }

  const formatted =
    to.key === "g" || to.key === "kg" || to.key === "ml" || to.key === "l"
      ? formatMetricNumber(value, to.key)
      : formatFraction(value);

  return {
    value,
    formatted,
    targetUnit: to,
    approximate: true,
    densityUsed: density,
  };
}

/**
 * Generates a compact culinary equivalence hint for an ingredient line
 * (e.g. "2 xícaras de farinha de trigo" -> "≈ 240g", "150g de manteiga" -> "≈ ¾ xíc").
 */
export function getQuickEquivalence(
  quantity: number | null,
  rawUnit: string,
  ingredientName: string
): string | null {
  if (quantity === null || quantity <= 0) return null;
  const unitKey = normalizeUnitKey(rawUnit);
  if (!unitKey) return null;

  const unitDef = UNIT_MAP.get(unitKey);
  if (!unitDef) return null;

  const density = findIngredientDensity(ingredientName);

  // Household volume -> weight (if density known) or ml
  if (unitDef.household) {
    if (density) {
      const res = convertMeasure(quantity, unitKey, "g", density);
      if (res && res.value >= 1) {
        if (res.value >= 1000) {
          const kgRes = convertMeasure(quantity, unitKey, "kg", density);
          if (kgRes) return `≈ ${kgRes.formatted}kg`;
        }
        return `≈ ${res.formatted}g`;
      }
    }
    const mlRes = convertMeasure(quantity, unitKey, "ml");
    if (mlRes && mlRes.value >= 1) {
      if (mlRes.value >= 1000) {
        const lRes = convertMeasure(quantity, unitKey, "l");
        if (lRes) return `≈ ${lRes.formatted}L`;
      }
      return `≈ ${mlRes.formatted} ml`;
    }
    return null;
  }

  // Weight (g / kg) -> household cup or tbsp when density is known
  if (unitDef.kind === "weight" && density) {
    const cupRes = convertMeasure(quantity, unitKey, "xicara", density);
    if (cupRes && cupRes.value >= 0.22) {
      return `≈ ${cupRes.formatted} xíc`;
    }
    const tbspRes = convertMeasure(quantity, unitKey, "colher_sopa", density);
    if (tbspRes && tbspRes.value >= 0.75) {
      return `≈ ${tbspRes.formatted} c. sopa`;
    }
    const tspRes = convertMeasure(quantity, unitKey, "colher_cha", density);
    if (tspRes && tspRes.value >= 0.4) {
      return `≈ ${tspRes.formatted} c. chá`;
    }
    return null;
  }

  // Metric volume (ml / l) -> household cup or tbsp
  if (unitDef.kind === "volume") {
    const cupRes = convertMeasure(quantity, unitKey, "xicara");
    if (cupRes && cupRes.value >= 0.22) {
      return `≈ ${cupRes.formatted} xíc`;
    }
    const tbspRes = convertMeasure(quantity, unitKey, "colher_sopa");
    if (tbspRes && tbspRes.value >= 0.75) {
      return `≈ ${tbspRes.formatted} c. sopa`;
    }
  }

  return null;
}
