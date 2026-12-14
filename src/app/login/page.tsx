"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, Sparkles, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/brand-logo";

type AuthMode = "password" | "signup" | "magic";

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

  async function handleGoogleLogin() {
    setLoading(true);
    setFeedback(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
      },
    });
    if (error) {
      setFeedback({ type: "error", text: error.message });
      setLoading(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    const supabase = createClient();

    if (mode === "magic") {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      setLoading(false);
      if (error) {
        setFeedback({ type: "error", text: error.message });
      } else {
        setFeedback({
          type: "info",
          text: "Enviamos um link mágico para o seu e-mail. Abra para entrar direto!",
        });
      }
      return;
    }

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
    <main className="min-h-dvh flex flex-col items-center justify-center px-5 py-10 bg-canvas">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2.5">
          <BrandLogo className="mx-auto w-16 h-16" />
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            Minhas Receitas
          </h1>
          <p className="text-sm text-ink-muted">
            Seu caderno de receitas pessoal no celular, sempre à mão na cozinha.
          </p>
        </div>

        <div className="bg-surface border border-border-subtle rounded-2xl p-6 shadow-xs space-y-5">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full min-h-12 px-4 rounded-xl border border-border-subtle bg-canvas hover:bg-tint text-ink font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
              />
            </svg>
            Continuar com Google
          </button>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-border-subtle w-full" />
            <span className="bg-surface px-3 text-xs text-ink-muted shrink-0">
              ou com seu e-mail
            </span>
            <div className="border-t border-border-subtle w-full" />
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-tint text-xs font-semibold">
            {(
              [
                ["password", "Entrar"],
                ["signup", "Criar conta"],
                ["magic", "Link mágico"],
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

            {mode !== "magic" && (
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
            )}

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
              {mode === "magic" ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  Enviar link mágico
                </>
              ) : mode === "signup" ? (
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
