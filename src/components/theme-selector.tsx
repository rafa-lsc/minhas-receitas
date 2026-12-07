"use client";

import { useEffect, useState } from "react";
import { Monitor, Sun, Moon } from "lucide-react";

type ThemePref = "system" | "light" | "dark";

function readStoredTheme(): ThemePref {
  if (typeof window === "undefined") return "system";
  try {
    const val = localStorage.getItem("color-scheme");
    if (val === "light" || val === "dark") return val;
  } catch {
    // Ignore storage errors
  }
  return "system";
}

function applyThemeToMeta(pref: ThemePref) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = pref === "system" ? "light dark" : pref;
  }
}

export function ThemeSelector() {
  const [pref, setPref] = useState<ThemePref>("system");
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    setPref(readStoredTheme());
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);

    const onMediaChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") {
        const next = readStoredTheme();
        setPref(next);
        applyThemeToMeta(next);
      }
    };

    mq.addEventListener("change", onMediaChange);
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", onMediaChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  function selectTheme(next: ThemePref) {
    setPref(next);
    applyThemeToMeta(next);
    try {
      if (next === "system") {
        localStorage.removeItem("color-scheme");
      } else {
        localStorage.setItem("color-scheme", next);
      }
    } catch {
      // Theme still applied to <meta> even if persistence fails
    }
  }

  const options: Array<{ value: ThemePref; label: string; sub?: string; icon: typeof Monitor }> = [
    {
      value: "system",
      label: "Sistema",
      sub: systemDark ? "Atual: escuro" : "Atual: claro",
      icon: Monitor,
    },
    { value: "light", label: "Claro", sub: "Papel quente", icon: Sun },
    { value: "dark", label: "Escuro", sub: "Espresso", icon: Moon },
  ];

  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Aparência do aplicativo">
      {options.map(({ value, label, sub, icon: Icon }) => {
        const active = pref === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => selectTheme(value)}
            className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col gap-1.5 ${
              active
                ? "border-terracotta bg-terracotta/10 text-ink"
                : "border-border-subtle bg-canvas text-ink-muted hover:text-ink hover:bg-subtle"
            }`}
          >
            <Icon
              className={`w-4 h-4 ${active ? "text-terracotta" : "text-ink-muted"}`}
              strokeWidth={1.75}
            />
            <span className="text-sm font-semibold text-ink">{label}</span>
            {sub && <span className="text-[11px] text-ink-muted">{sub}</span>}
          </button>
        );
      })}
    </div>
  );
}
