import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseFreeTextRecipe,
  parseIngredientLine,
  parseQuantityAndUnit,
  formatQuantityAndUnitInput,
  detectTimerSeconds,
  formatQuantity,
} from "./recipe-parser.ts";

describe("recipe-parser (PT-BR)", () => {
  it("extrai frações, unidades brasileiras e observações", () => {
    const ing1 = parseIngredientLine("- 1 ½ xícara de farinha de trigo (peneirada)", 0);
    assert.equal(ing1.quantity, 1.5);
    assert.equal(ing1.unit, "xícara");
    assert.equal(ing1.name, "farinha de trigo");
    assert.equal(ing1.note, "peneirada");

    const ing2 = parseIngredientLine("2 colheres de sopa de manteiga", 1);
    assert.equal(ing2.quantity, 2);
    assert.equal(ing2.unit, "colher de sopa");
    assert.equal(ing2.name, "manteiga");

    const ing3 = parseIngredientLine("Sal a gosto", 2);
    assert.equal(ing3.quantity, null);
    assert.equal(ing3.unit, "a gosto");
    assert.equal(ing3.name, "Sal");
  });

  it("detecta tempos de timer em passos", () => {
    assert.equal(detectTimerSeconds("Asse em forno a 180°C por 35 minutos."), 2100);
    assert.equal(detectTimerSeconds("Deixe descansar 1 hora e 30 minutos."), 5400);
    assert.equal(detectTimerSeconds("Bata por 45 segundos."), 45);
    assert.equal(detectTimerSeconds("Misture delicadamente até ficar homogêneo."), null);
  });

  it("estrutura uma receita completa colada do bloco de notas", () => {
    const raw = `
Bolo de Cenoura da Casa
Rende 8 porções
Tempo de preparo: 50 min

Ingredientes:
Massa:
- 3 cenouras médias
- 1/2 xícara de óleo
- 2 xícaras de farinha de trigo
Cobertura:
- 4 colheres de sopa de cacau em pó

Modo de preparo:
1. Bata as cenouras e o óleo no liquidificador por 3 minutos.
2. Misture a farinha e leve ao forno por 40 min.
    `;

    const parsed = parseFreeTextRecipe(raw);
    assert.equal(parsed.title, "Bolo de Cenoura da Casa");
    assert.equal(parsed.servings, 8);
    assert.equal(parsed.prep_time_min, 50);
    assert.equal(parsed.ingredients.length, 4);
    assert.equal(parsed.ingredients[0].group_name, "Massa");
    assert.equal(parsed.ingredients[3].group_name, "Cobertura");
    assert.equal(parsed.steps.length, 2);
    assert.equal(parsed.steps[0].timer_seconds, 180);
    assert.equal(parsed.steps[1].timer_seconds, 2400);
  });

  it("formata frações legíveis para cozinha", () => {
    assert.equal(formatQuantity(0.5), "½");
    assert.equal(formatQuantity(1.5), "1 ½");
    assert.equal(formatQuantity(2.25), "2 ¼");
    assert.equal(formatQuantity(250), "250");
  });

  it("interpreta e formata campo único de quantidade com medida", () => {
    assert.deepEqual(parseQuantityAndUnit("200g"), { quantity: 200, unit: "g" });
    assert.deepEqual(parseQuantityAndUnit("2 xícaras"), { quantity: 2, unit: "xícara" });
    assert.deepEqual(parseQuantityAndUnit("1/2 col. sopa"), {
      quantity: 0.5,
      unit: "colher de sopa",
    });
    assert.deepEqual(parseQuantityAndUnit("1,5 L"), { quantity: 1.5, unit: "l" });
    assert.deepEqual(parseQuantityAndUnit("a gosto"), { quantity: null, unit: "a gosto" });
    assert.deepEqual(parseQuantityAndUnit("3"), { quantity: 3, unit: "" });
    assert.deepEqual(parseQuantityAndUnit("2 latas pequenas"), {
      quantity: 2,
      unit: "latas pequenas",
    });

    assert.equal(formatQuantityAndUnitInput(200, "g"), "200g");
    assert.equal(formatQuantityAndUnitInput(2, "xícara"), "2 xícara");
    assert.equal(formatQuantityAndUnitInput(0.5, "colher de sopa"), "½ colher de sopa");
    assert.equal(formatQuantityAndUnitInput(null, "a gosto"), "a gosto");
    assert.equal(formatQuantityAndUnitInput(3, ""), "3");
  });
});
