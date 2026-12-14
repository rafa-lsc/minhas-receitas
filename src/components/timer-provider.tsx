"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Plus,
  X,
  BellRing,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export interface ActiveTimer {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  targetEndTime: number | null;
  status: "running" | "paused" | "done";
}

interface TimerContextValue {
  timers: ActiveTimer[];
  startTimer: (label: string, durationSeconds: number) => void;
  toggleTimer: (id: string) => void;
  resetTimer: (id: string) => void;
  addMinute: (id: string) => void;
  removeTimer: (id: string) => void;
}

const TimerContext = createContext<TimerContextValue | null>(null);

export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) {
    return `${hours}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  return new Ctx();
}

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [minimized, setMinimized] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const ensureAudioUnlocked = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = getAudioContext();
      }
      if (audioCtxRef.current?.state === "suspended") {
        void audioCtxRef.current.resume();
      }
    } catch {
      // Ignore audio errors on restricted devices
    }
  }, []);

  const playChime = useCallback((label: string) => {
    try {
      const ctx = audioCtxRef.current ?? getAudioContext();
      if (ctx) {
        audioCtxRef.current = ctx;
        if (ctx.state === "suspended") {
          void ctx.resume();
        }
        const now = ctx.currentTime;
        const notes = [880, 1174.66, 1318.51]; // A5, D6, E6
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + idx * 0.18);
          gain.gain.setValueAtTime(0.0001, now + idx * 0.18);
          gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.18 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.18 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.18);
          osc.stop(now + idx * 0.18 + 0.36);
        });
      }
    } catch {
      // Ignore Web Audio errors
    }

    try {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([250, 120, 250, 120, 400]);
      }
    } catch {
      // Ignore vibration errors
    }

    try {
      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        new Notification("Tempo esgotado!", {
          body: label,
          icon: "/icon.svg",
        });
      }
    } catch {
      // Ignore notification errors
    }
  }, []);

  const startTimer = useCallback(
    (label: string, durationSeconds: number) => {
      const safeSecs = Math.max(1, Math.round(durationSeconds));
      ensureAudioUnlocked();

      // Request notification permission softly on first timer if still default
      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "default"
      ) {
        Notification.requestPermission().catch(() => {});
      }

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const now = Date.now();
      setTimers((prev) => [
        ...prev,
        {
          id,
          label: label.trim() || "Timer de cozinha",
          totalSeconds: safeSecs,
          remainingSeconds: safeSecs,
          targetEndTime: now + safeSecs * 1000,
          status: "running",
        },
      ]);
      setMinimized(false);
    },
    [ensureAudioUnlocked]
  );

  const toggleTimer = useCallback(
    (id: string) => {
      ensureAudioUnlocked();
      const now = Date.now();
      setTimers((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          if (t.status === "running") {
            const left = t.targetEndTime
              ? Math.max(0, Math.ceil((t.targetEndTime - now) / 1000))
              : t.remainingSeconds;
            return {
              ...t,
              remainingSeconds: left,
              targetEndTime: null,
              status: "paused",
            };
          }
          if (t.status === "paused") {
            return {
              ...t,
              targetEndTime: now + t.remainingSeconds * 1000,
              status: "running",
            };
          }
          // If done, restart from totalSeconds
          return {
            ...t,
            remainingSeconds: t.totalSeconds,
            targetEndTime: now + t.totalSeconds * 1000,
            status: "running",
          };
        })
      );
    },
    [ensureAudioUnlocked]
  );

  const resetTimer = useCallback(
    (id: string) => {
      ensureAudioUnlocked();
      const now = Date.now();
      setTimers((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                remainingSeconds: t.totalSeconds,
                targetEndTime: now + t.totalSeconds * 1000,
                status: "running",
              }
            : t
        )
      );
    },
    [ensureAudioUnlocked]
  );

  const addMinute = useCallback(
    (id: string) => {
      ensureAudioUnlocked();
      const now = Date.now();
      setTimers((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          if (t.status === "running" && t.targetEndTime) {
            const newEnd = t.targetEndTime + 60_000;
            return {
              ...t,
              totalSeconds: t.totalSeconds + 60,
              remainingSeconds: Math.max(0, Math.ceil((newEnd - now) / 1000)),
              targetEndTime: newEnd,
            };
          }
          const nextRemaining = t.remainingSeconds + 60;
          return {
            ...t,
            totalSeconds: Math.max(t.totalSeconds, nextRemaining),
            remainingSeconds: nextRemaining,
            targetEndTime: t.status === "done" ? now + nextRemaining * 1000 : null,
            status: t.status === "done" ? "running" : t.status,
          };
        })
      );
    },
    [ensureAudioUnlocked]
  );

  const removeTimer = useCallback((id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const hasRunning = timers.some((t) => t.status === "running");

  useEffect(() => {
    if (!hasRunning) return;

    const interval = window.setInterval(() => {
      const now = Date.now();
      const finishedLabels: string[] = [];

      setTimers((prev) => {
        let changed = false;
        const next = prev.map((t) => {
          if (t.status !== "running" || !t.targetEndTime) return t;
          const left = Math.max(0, Math.ceil((t.targetEndTime - now) / 1000));
          if (left === 0) {
            changed = true;
            finishedLabels.push(t.label);
            return {
              ...t,
              remainingSeconds: 0,
              targetEndTime: null,
              status: "done" as const,
            };
          }
          if (left !== t.remainingSeconds) {
            changed = true;
            return { ...t, remainingSeconds: left };
          }
          return t;
        });
        return changed ? next : prev;
      });

      if (finishedLabels.length > 0) {
        setMinimized(false);
        finishedLabels.forEach((lbl) => playChime(lbl));
      }
    }, 400);

    return () => window.clearInterval(interval);
  }, [hasRunning, playChime]);

  const doneCount = timers.filter((t) => t.status === "done").length;

  return (
    <TimerContext.Provider
      value={{
        timers,
        startTimer,
        toggleTimer,
        resetTimer,
        addMinute,
        removeTimer,
      }}
    >
      {children}

      {/* Barra flutuante persistente de timers */}
      {timers.length > 0 && (
        <aside
          aria-label="Timers ativos"
          className="fixed left-3 right-3 bottom-[96px] md:left-auto md:right-6 md:bottom-6 md:w-88 z-30"
        >
          <div
            className={`rounded-2xl border shadow-xl overflow-hidden transition-colors ${
              doneCount > 0
                ? "bg-brand text-white border-white/30"
                : "bg-[#093D59] text-white border-white/15"
            }`}
          >
            {/* Header da barra */}
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMinimized((m) => !m)}
                className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
              >
                {doneCount > 0 ? (
                  <BellRing className="w-4 h-4 shrink-0 animate-bounce" />
                ) : (
                  <Timer className="w-4 h-4 text-[#7EBFF6] shrink-0" />
                )}
                <span className="text-xs font-semibold truncate">
                  {doneCount > 0
                    ? `${doneCount} timer${doneCount > 1 ? "s" : ""} concluído${doneCount > 1 ? "s" : ""}!`
                    : `${timers.length} timer${timers.length > 1 ? "s" : ""} na cozinha`}
                </span>
                {minimized && timers[0] && (
                  <span className="ml-auto text-sm font-bold tabular-nums text-[#7EBFF6]">
                    {formatTimerClock(timers[0].remainingSeconds)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMinimized((m) => !m)}
                aria-label={minimized ? "Expandir timers" : "Minimizar timers"}
                className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                {minimized ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Lista de timers */}
            {!minimized && (
              <ul className="divide-y divide-white/10 border-t border-white/10 max-h-60 overflow-y-auto">
                {timers.map((t) => {
                  const progress =
                    t.totalSeconds > 0
                      ? Math.min(
                          100,
                          Math.max(
                            0,
                            ((t.totalSeconds - t.remainingSeconds) /
                              t.totalSeconds) *
                              100
                          )
                        )
                      : 100;

                  return (
                    <li key={t.id} className="px-3.5 py-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-white/80 truncate">
                            {t.label}
                          </p>
                          <p
                            className={`text-xl font-bold tabular-nums leading-tight ${
                              t.status === "done"
                                ? "text-white animate-pulse"
                                : "text-white"
                            }`}
                          >
                            {t.status === "done"
                              ? "Pronto!"
                              : formatTimerClock(t.remainingSeconds)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => addMinute(t.id)}
                            title="Adicionar 1 minuto"
                            className="h-8 px-2 rounded-lg bg-white/12 hover:bg-white/20 text-[11px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            1m
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleTimer(t.id)}
                            aria-label={
                              t.status === "running"
                                ? "Pausar timer"
                                : "Retomar timer"
                            }
                            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                          >
                            {t.status === "running" ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => resetTimer(t.id)}
                            aria-label="Reiniciar timer"
                            className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer text-white/80 hover:text-white"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => removeTimer(t.id)}
                            aria-label="Remover timer"
                            className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer text-white/75 hover:text-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="h-1 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full bg-[#7EBFF6] transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      )}
    </TimerContext.Provider>
  );
}

export function useTimers(): TimerContextValue {
  const ctx = useContext(TimerContext);
  if (!ctx) {
    throw new Error("useTimers deve ser usado dentro de TimerProvider.");
  }
  return ctx;
}
