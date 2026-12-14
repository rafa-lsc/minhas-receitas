import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatRecipeForWhatsApp } from "./format-whatsapp.ts";
import type { Recipe } from "../../types/database.ts";

const SAMPLE_RECIPE: Recipe = {
  id: "r1",
  owner_id: "u1",
  title: "Petit Gateau",
  description: "Clássico da confeitaria francesa",
  cover_image_path: null,
  servings: 5,
  yield_unit: "unidades",
  prep_time_min: 20,
  difficulty: 2,
  reference_urls: [],
  tags: ["Sobremesas"],
  visibility: "unlisted",
  share_token: "abc1234567",
  cloned_from_id: null,
  original_author_name: null,
  created_at: "",
  updated_at: "",
  recipe_ingredients: [
    { position: 0, group_name: "", quantity: 150, unit: "g", name: "manteiga", note: "" },
    { position: 1, group_name: "", quantity: 3, unit: "", name: "ovos", note: "" },
  ],
  recipe_steps: [
    { step_number: 1, instruction: "Derreta o chocolate com a manteiga.", timer_seconds: null },
    { step_number: 2, instruction: "Asse por 10 min a 180 °C.", timer_seconds: 600 },
  ],
};

describe("formatRecipeForWhatsApp", () => {
  it("formata receita respeitando o multiplicador de porções e link", () => {
    const text = formatRecipeForWhatsApp({
      recipe: SAMPLE_RECIPE,
      desiredServings: 10,
      shareUrl: "https://receitas.app/r/abc1234567",
    });

    assert.ok(text.includes("*Petit Gateau*"));
    assert.ok(text.includes("🍽 10 unidades"));
    assert.ok(text.includes("• 300g de manteiga"));
    assert.ok(text.includes("• 6 ovos"));
    assert.ok(text.includes("1. Derreta o chocolate com a manteiga."));
    assert.ok(text.includes("https://receitas.app/r/abc1234567"));
  });
});
