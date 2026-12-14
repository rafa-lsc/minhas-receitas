"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/brand-logo";

type AuthMode = "password" | "signup";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") ?? "/";
  const safeNext = rawNext.startsWith("/") ? rawNext : "/";
  const [mode, setMode] = useState<AuthMode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "info"; text: string } | null>(null);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    const supabase = createClient();

    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name.trim() || email.split("@")[0] },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      setLoading(false);
      if (error) {
        setFeedback({ type: "error", text: error.message });
      } else {
        setFeedback({
          type: "info",
          text: "Conta criada! Confira seu e-mail para confirmar ou faça login.",
        });
      }
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setFeedback({ type: "error", text: "E-mail ou senha inválidos." });
    } else {
      router.push(safeNext);
      router.refresh();
    }
  }

  return (
    <main className="min-h-dvh flex flex-col items-center justify-start px-5 pt-10 sm:pt-16 pb-10 bg-canvas">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2.5">
          <BrandLogo className="mx-auto w-28 h-28 sm:w-32 sm:h-32" />
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            Minhas Receitas
          </h1>
          <p className="text-sm text-ink-muted">
            Seu caderno de receitas pessoal no celular, sempre à mão na cozinha.
          </p>
        </div>

        <div className="bg-surface border border-border-subtle rounded-2xl p-6 shadow-xs space-y-5">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-tint text-xs font-semibold">
            {(
              [
                ["password", "Entrar"],
                ["signup", "Criar conta"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMode(key);
                  setFeedback(null);
                }}
                className={`py-2 rounded-lg transition-colors cursor-pointer ${
                  mode === key
                    ? "bg-surface text-brand shadow-2xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {mode === "signup" && (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-ink-muted">Seu nome</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Rafael"
                  autoComplete="name"
                  className="w-full min-h-11 px-3.5 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-medium text-ink-muted">E-mail</span>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  autoComplete="email"
                  className="w-full min-h-11 pl-10 pr-3.5 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
                />
              </div>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-ink-muted">Senha</span>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  className="w-full min-h-11 pl-10 pr-3.5 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
                />
              </div>
            </label>

            {feedback && (
              <p
                className={`text-xs rounded-xl px-3.5 py-2.5 ${
                  feedback.type === "error"
                    ? "bg-danger/10 text-danger"
                    : "bg-tint text-brand"
                }`}
              >
                {feedback.text}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-12 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {mode === "signup" ? (
                <>
                  Criar minha conta
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  Entrar no meu caderno
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-canvas" />}>
      <LoginContent />
    </Suspense>
  );
}
