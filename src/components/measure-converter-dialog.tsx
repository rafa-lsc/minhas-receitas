"use client";

import { useEffect, useState } from "react";
import { ArrowLeftRight, Scale } from "lucide-react";
import { ModalDialog } from "@/components/modal-dialog";
import {
  INGREDIENT_DENSITIES,
  MEASURE_UNITS,
  convertMeasure,
  findIngredientDensity,
  type MeasureUnitKey,
} from "@/lib/kitchen/measures";

export interface ConverterPreset {
  amount?: number;
  fromUnit?: MeasureUnitKey;
  toUnit?: MeasureUnitKey;
  ingredientName?: string;
}

interface MeasureConverterDialogProps {
  open: boolean;
  onClose: () => void;
  preset?: ConverterPreset | null;
}

export function MeasureConverterDialog({
  open,
  onClose,
  preset,
}: MeasureConverterDialogProps) {
  const [amountText, setAmountText] = useState("1");
  const [fromUnit, setFromUnit] = useState<MeasureUnitKey>("xicara");
  const [toUnit, setToUnit] = useState<MeasureUnitKey>("g");
  const [densityId, setDensityId] = useState<string>("farinha_trigo");

  useEffect(() => {
    if (!open || !preset) return;

    if (preset.amount && Number.isFinite(preset.amount)) {
      setAmountText(String(Number(preset.amount.toFixed(2))).replace(".", ","));
    } else {
      setAmountText("1");
    }

    const initialFrom = preset.fromUnit ?? "xicara";
    setFromUnit(initialFrom);

    const matched = preset.ingredientName
      ? findIngredientDensity(preset.ingredientName)
      : null;

    if (matched) {
      setDensityId(matched.id);
    }

    if (preset.toUnit) {
      setToUnit(preset.toUnit);
    } else if (initialFrom === "g" || initialFrom === "kg") {
      setToUnit("xicara");
    } else if (matched) {
      setToUnit("g");
    } else {
      setToUnit(initialFrom === "ml" ? "xicara" : "ml");
    }
  }, [open, preset]);

  const parsedAmount = Number(amountText.replace(",", "."));
  const selectedDensity =
    INGREDIENT_DENSITIES.find((d) => d.id === densityId) ?? null;

  const fromDef = MEASURE_UNITS.find((u) => u.key === fromUnit);
  const toDef = MEASURE_UNITS.find((u) => u.key === toUnit);
  const needsDensity = fromDef && toDef && fromDef.kind !== toDef.kind;

  const result =
    Number.isFinite(parsedAmount) && parsedAmount > 0
      ? convertMeasure(parsedAmount, fromUnit, toUnit, selectedDensity)
      : null;

  function handleSwap() {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Conversor de medidas"
      variant="sheet"
    >
      <div className="space-y-4">
        {/* Quantidade */}
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-ink-muted">
            Quantidade
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            placeholder="Ex: 1,5"
            className="w-full min-h-11 px-3.5 rounded-xl border border-border-subtle bg-canvas text-ink text-base font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
        </label>

        {/* De -> Para */}
        <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-end">
          <label className="block space-y-1 min-w-0">
            <span className="text-xs font-semibold text-ink-muted">De</span>
            <select
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value as MeasureUnitKey)}
              className="w-full min-h-11 px-2.5 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
            >
              {MEASURE_UNITS.map((u) => (
                <option key={u.key} value={u.key}>
                  {u.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleSwap}
            aria-label="Inverter unidades"
            className="w-10 h-11 rounded-xl bg-tint hover:bg-tint/80 text-brand flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" strokeWidth={2} />
          </button>

          <label className="block space-y-1 min-w-0">
            <span className="text-xs font-semibold text-ink-muted">Para</span>
            <select
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value as MeasureUnitKey)}
              className="w-full min-h-11 px-2.5 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
            >
              {MEASURE_UNITS.map((u) => (
                <option key={u.key} value={u.key}>
                  {u.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Ingrediente (quando cruza volume ↔ peso) */}
        {needsDensity && (
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-ink-muted inline-flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-brand" />
              Ingrediente (densidade aproximada)
            </span>
            <select
              value={densityId}
              onChange={(e) => setDensityId(e.target.value)}
              className="w-full min-h-11 px-3 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
            >
              {INGREDIENT_DENSITIES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label} ({d.gramsPerCup}g / xíc)
                </option>
              ))}
            </select>
          </label>
        )}

        {/* Resultado */}
        <div className="bg-metric rounded-2xl p-4 text-center space-y-1">
          <p className="text-xs font-medium text-ink-muted">
            {result?.approximate ? "Equivalência aproximada" : "Resultado exato"}
          </p>
          <p className="text-3xl font-bold text-brand tabular-nums">
            {result ? `${result.formatted} ${result.targetUnit.shortLabel}` : "—"}
          </p>
          {result?.densityUsed && (
            <p className="text-[11px] text-ink-muted">
              Base: {result.densityUsed.label} ({result.densityUsed.gramsPerCup}g por xícara de 240 ml)
            </p>
          )}
        </div>

        {/* Referência rápida culinária brasileira */}
        <div className="rounded-xl bg-tint/60 p-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-ink-muted tabular-nums">
          <span>1 xícara = <strong className="text-ink">240 ml</strong></span>
          <span>1 copo = <strong className="text-ink">190 ml</strong></span>
          <span>1 c. sopa = <strong className="text-ink">15 ml</strong></span>
          <span>1 c. chá = <strong className="text-ink">5 ml</strong></span>
        </div>
      </div>
    </ModalDialog>
  );
}
