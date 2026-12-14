import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  scaleQuantity,
  formatScaledQuantity,
  findIngredientDensity,
  normalizeUnitKey,
  convertMeasure,
  getQuickEquivalence,
} from "./measures.ts";

describe("kitchen measures (PT-BR)", () => {
  it("escala porções e formata frações e métricas corretamente", () => {
    assert.equal(scaleQuantity(2, 4, 2), 1);
    assert.equal(scaleQuantity(1, 4, 2), 0.5);
    assert.equal(formatScaledQuantity(0.5, "xícara"), "½");
    assert.equal(formatScaledQuantity(1.5, "colher de sopa"), "1 ½");
    assert.equal(formatScaledQuantity(150.4, "g"), "150");
    assert.equal(formatScaledQuantity(7.5, "g"), "7,5");
    assert.equal(formatScaledQuantity(1.25, "kg"), "1,25");
  });

  it("reconhece unidades brasileiras e densidades sem acento", () => {
    assert.equal(normalizeUnitKey("xícaras"), "xicara");
    assert.equal(normalizeUnitKey("colher de sopa"), "colher_sopa");
    assert.equal(normalizeUnitKey("c.c."), "colher_cha");
    assert.equal(normalizeUnitKey("g"), "g");

    const flour = findIngredientDensity("farinha de trigo peneirada");
    assert.equal(flour?.gramsPerCup, 120);

    const brownSugar = findIngredientDensity("Açúcar Mascavo");
    assert.equal(brownSugar?.gramsPerCup, 150);

    const butter = findIngredientDensity("Manteiga sem sal");
    assert.equal(butter?.gramsPerCup, 200);
  });

  it("converte volume ↔ volume e volume ↔ peso com precisão culinária", () => {
    const cupToMl = convertMeasure(1, "xicara", "ml");
    assert.equal(cupToMl?.value, 240);
    assert.equal(cupToMl?.formatted, "240");
    assert.equal(cupToMl?.approximate, false);

    const flourCupToGrams = convertMeasure(2, "xicara", "g", "farinha de trigo");
    assert.equal(flourCupToGrams?.value, 240);
    assert.equal(flourCupToGrams?.formatted, "240");
    assert.equal(flourCupToGrams?.approximate, true);

    const butterGramsToCup = convertMeasure(150, "g", "xicara", "manteiga");
    assert.equal(butterGramsToCup?.formatted, "¾");
  });

  it("gera equivalência rápida para linha de ingrediente", () => {
    assert.equal(getQuickEquivalence(2, "xícara", "farinha de trigo"), "≈ 240g");
    assert.equal(getQuickEquivalence(150, "g", "manteiga"), "≈ ¾ xíc");
    assert.equal(getQuickEquivalence(240, "ml", "leite"), "≈ 1 xíc");
    assert.equal(getQuickEquivalence(3, "", "ovos"), null);
  });
});
