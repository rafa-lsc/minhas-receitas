import type { RecipeFormInput, RecipeIngredient, RecipeStep } from "@/types/database";

const UNICODE_FRACTIONS: Record<string, string> = {
  "¼": "1/4",
  "½": "1/2",
  "¾": "3/4",
  "⅓": "1/3",
  "⅔": "2/3",
  "⅛": "1/8",
};

const UNIT_PATTERNS: Array<{ regex: RegExp; normalized: string }> = [
  { regex: /^col(?:her(?:es)?|\.?)\s+(?:de\s+)?sopa\b/i, normalized: "colher de sopa" },
  { regex: /^col(?:her(?:es)?|\.?)\s+(?:de\s+)?ch[aá]\b/i, normalized: "colher de chá" },
  { regex: /^col(?:her(?:es)?|\.?)\s+(?:de\s+)?sobremesa\b/i, normalized: "colher de sobremesa" },
  { regex: /^col(?:her(?:es)?|\.?)\s+(?:de\s+)?caf[eé]\b/i, normalized: "colher de café" },
  { regex: /^c\.?\s*s\.?\b/i, normalized: "colher de sopa" },
  { regex: /^c\.?\s*c\.?\b/i, normalized: "colher de chá" },
  { regex: /^x[ií]cara(?:s)?(?:\s+de\s+ch[aá])?\b/i, normalized: "xícara" },
  { regex: /^x[ií]c\.?\b/i, normalized: "xícara" },
  { regex: /^copo(?:s)?(?:\s+americano(?:s)?)?\b/i, normalized: "copo" },
  { regex: /^quilograma(?:s)?\b|^quilo(?:s)?\b|^kg\b/i, normalized: "kg" },
  { regex: /^grama(?:s)?\b|^g\b/i, normalized: "g" },
  { regex: /^mililitro(?:s)?\b|^ml\b/i, normalized: "ml" },
  { regex: /^litro(?:s)?\b|^l\b/i, normalized: "l" },
  { regex: /^lata(?:s)?\b/i, normalized: "lata" },
  { regex: /^caixa(?:s)?\b|^caixinha(?:s)?\b/i, normalized: "caixa" },
  { regex: /^pacote(?:s)?\b/i, normalized: "pacote" },
  { regex: /^pitada(?:s)?\b/i, normalized: "pitada" },
  { regex: /^dente(?:s)?\b/i, normalized: "dente" },
  { regex: /^fatia(?:s)?\b/i, normalized: "fatia" },
  { regex: /^ramo(?:s)?\b/i, normalized: "ramo" },
  { regex: /^ma[cç]o(?:s)?\b/i, normalized: "maço" },
  { regex: /^unidade(?:s)?\b|^un\.?\b/i, normalized: "un" },
];

function replaceUnicodeFractions(text: string): string {
  return text.replace(/[¼½¾⅓⅔⅛]/g, (m) => ` ${UNICODE_FRACTIONS[m]} `);
}

export function parseQuantityToken(raw: string): number | null {
  const cleaned = replaceUnicodeFractions(raw).trim().replace(",", ".");

  // Mixed number: "1 1/2"
  const mixed = cleaned.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const denom = Number(mixed[3]);
    if (denom > 0) return Number(mixed[1]) + Number(mixed[2]) / denom;
  }

  // Simple fraction: "1/2"
  const frac = cleaned.match(/^(\d+)\/(\d+)$/);
  if (frac) {
    const denom = Number(frac[2]);
    if (denom > 0) return Number(frac[1]) / denom;
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function detectTimerSeconds(text: string): number | null {
  // "1 hora e 30 minutos", "1h30", "2 horas"
  const hoursAndMins = text.match(
    /(\d+(?:[.,]\d+)?)\s*(?:horas|hora|h)\b\s*(?:e\s*)?(\d+)?\s*(?:minutos|minuto|min\.?)?/i
  );
  if (hoursAndMins) {
    const hours = Number(hoursAndMins[1].replace(",", "."));
    const mins = hoursAndMins[2] ? Number(hoursAndMins[2]) : 0;
    const total = Math.round(hours * 3600 + mins * 60);
    if (total > 0) return total;
  }

  // "25 min", "40 minutos", "25 a 30 minutos" (usa o primeiro valor)
  const minsMatch = text.match(/(\d+)\s*(?:a\s*\d+\s*)?(?:min|min\.|minuto|minutos)\b/i);
  if (minsMatch) {
    const mins = Number(minsMatch[1]);
    if (mins > 0) return mins * 60;
  }

  // "30 segundos", "45 seg"
  const secsMatch = text.match(/(\d+)\s*(?:seg|seg\.|segundo|segundos)\b/i);
  if (secsMatch) {
    const secs = Number(secsMatch[1]);
    if (secs > 0) return secs;
  }

  return null;
}

export function parseIngredientLine(
  rawLine: string,
  position: number,
  groupName = ""
): RecipeIngredient {
  const cleaned = replaceUnicodeFractions(rawLine)
    .replace(/^[-•*–—]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

  // Check "a gosto" at the end
  if (/\ba\s+gosto$/i.test(cleaned)) {
    const name = cleaned.replace(/\s*,?\s*a\s+gosto$/i, "").trim();
    return {
      position,
      group_name: groupName,
      quantity: null,
      unit: "a gosto",
      name: name || cleaned,
      note: "",
    };
  }

  // Match leading quantity (e.g. "1 1/2", "1/2", "2,5", "200")
  const qtyMatch = cleaned.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!qtyMatch) {
    return {
      position,
      group_name: groupName,
      quantity: null,
      unit: "",
      name: cleaned,
      note: "",
    };
  }

  const quantity = parseQuantityToken(qtyMatch[1]);
  let rest = qtyMatch[2].trim();
  let unit = "";

  for (const pattern of UNIT_PATTERNS) {
    const m = rest.match(pattern.regex);
    if (m) {
      unit = pattern.normalized;
      rest = rest.slice(m[0].length).trim();
      break;
    }
  }

  // Strip leading "de " / "da " / "do "
  rest = rest.replace(/^(?:de|da|do|das|dos)\s+/i, "").trim();

  // Extract parenthetical note: "farinha de trigo (peneirada)"
  let note = "";
  const noteMatch = rest.match(/\(([^)]+)\)\s*$/);
  if (noteMatch) {
    note = noteMatch[1].trim();
    rest = rest.slice(0, noteMatch.index).trim();
  }

  return {
    position,
    group_name: groupName,
    quantity,
    unit,
    name: rest || cleaned,
    note,
  };
}

export function parseFreeTextRecipe(rawText: string): RecipeFormInput {
  const lines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let title = "";
  let servings = 4;
  let yieldUnit = "porções";
  let prepTimeMin: number | null = null;
  const ingredients: RecipeIngredient[] = [];
  const steps: RecipeStep[] = [];

  let section: "header" | "ingredients" | "steps" = "header";
  let currentGroup = "";

  for (const line of lines) {
    // Detect main section headers
    if (/^ingredientes\s*:?$/i.test(line)) {
      section = "ingredients";
      currentGroup = "";
      continue;
    }
    if (/^(?:modo\s+de\s+preparo|preparo|passo\s+a\s+passo|instru[cç][õo]es)\s*:?$/i.test(line)) {
      section = "steps";
      continue;
    }

    // Detect metadata lines in header
    if (section === "header") {
      const servingsMatch = line.match(
        /(?:rende|rendimento|por[cç][õo]es)\s*:?\s*(\d+)(?:\s+([a-zA-ZÀ-ÿ]+))?/i
      );
      if (servingsMatch) {
        servings = Math.max(1, Number(servingsMatch[1]));
        if (servingsMatch[2]) {
          yieldUnit = servingsMatch[2].toLowerCase();
        }
        continue;
      }

      const timeMatch = line.match(/(?:tempo(?:\s+de\s+preparo)?|preparo)\s*:?\s*(.+)/i);
      if (timeMatch) {
        const secs = detectTimerSeconds(timeMatch[1]);
        if (secs) prepTimeMin = Math.max(1, Math.round(secs / 60));
        continue;
      }

      if (!title) {
        title = line.replace(/^#+\s*/, "").trim();
        continue;
      }

      // If we already have a title and line starts with a quantity or bullet, assume ingredients began
      if (/^([-•*]|\d|[¼½¾⅓⅔])/.test(line)) {
        section = "ingredients";
      } else {
        continue;
      }
    }

    if (section === "ingredients") {
      // Sub-group heading like "Massa:" or "Cobertura:"
      if (/^[A-Za-zÀ-ÿ\s]{2,30}:$/.test(line) && !/\d/.test(line)) {
        currentGroup = line.replace(/:$/, "").trim();
        continue;
      }

      ingredients.push(parseIngredientLine(line, ingredients.length, currentGroup));
      continue;
    }

    if (section === "steps") {
      const instruction = line.replace(/^\d+[.)]\s*|^[-•*]\s*/, "").trim();
      if (!instruction) continue;
      steps.push({
        step_number: steps.length + 1,
        instruction,
        timer_seconds: detectTimerSeconds(instruction),
      });
    }
  }

  return {
    title: title || "Nova Receita",
    description: "",
    servings,
    yield_unit: yieldUnit,
    prep_time_min: prepTimeMin,
    difficulty: null,
    reference_urls: [],
    tags: [],
    cover_image_path: null,
    ingredients,
    steps,
  };
}

export function formatQuantity(quantity: number | null): string {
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

const COMPACT_INPUT_UNITS = new Set(["g", "kg", "ml", "l"]);

/**
 * Interpreta um campo único de quantidade + medida digitado pelo usuário
 * (ex: "200g", "2 xícaras", "1/2 col. sopa", "1,5 L", "a gosto", "3")
 * preservando compatibilidade com escala de porções e conversor de medidas.
 */
export function parseQuantityAndUnit(raw: string): {
  quantity: number | null;
  unit: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { quantity: null, unit: "" };
  }

  if (/^a\s+gosto$/i.test(trimmed)) {
    return { quantity: null, unit: "a gosto" };
  }

  const cleaned = replaceUnicodeFractions(trimmed).replace(/\s+/g, " ").trim();

  const qtyMatch = cleaned.match(
    /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)\s*(.*)$/
  );
  if (!qtyMatch) {
    return { quantity: null, unit: trimmed };
  }

  const quantity = parseQuantityToken(qtyMatch[1]);
  const rest = qtyMatch[2].trim();
  if (!rest) {
    return { quantity, unit: "" };
  }

  for (const pattern of UNIT_PATTERNS) {
    const m = rest.match(pattern.regex);
    if (m) {
      const leftover = rest.slice(m[0].length).replace(/^\.+/, "").trim();
      if (!leftover) {
        return { quantity, unit: pattern.normalized };
      }
      break;
    }
  }

  return { quantity, unit: rest };
}

/**
 * Formata `{ quantity, unit }` de volta para edição em campo único.
 */
export function formatQuantityAndUnitInput(
  quantity: number | null,
  unit: string
): string {
  const qtyStr = formatQuantity(quantity);
  const cleanUnit = unit.trim();

  if (qtyStr && cleanUnit) {
    if (COMPACT_INPUT_UNITS.has(cleanUnit.toLowerCase())) {
      return `${qtyStr}${cleanUnit}`;
    }
    return `${qtyStr} ${cleanUnit}`;
  }

  return qtyStr || cleanUnit;
}
