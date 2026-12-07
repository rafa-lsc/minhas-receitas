import { AppShell } from "@/components/app-shell";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { BookOpen, Terminal, Database, KeyRound } from "lucide-react";

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <main className="min-h-dvh bg-canvas text-ink flex items-center justify-center p-5">
        <div className="max-w-lg w-full bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-terracotta text-white flex items-center justify-center">
              <BookOpen className="w-6 h-6" strokeWidth={1.75} />
            </span>
            <div>
              <h1 className="font-display text-2xl font-semibold text-ink">
                Minhas Receitas
              </h1>
              <p className="text-xs text-ink-muted">Falta conectar o Supabase</p>
            </div>
          </div>

          <p className="text-sm text-ink-muted leading-relaxed">
            O projeto está pronto! Para ativar login, banco de dados e upload de fotos, siga o guia em <code className="px-1.5 py-0.5 rounded bg-subtle text-ink text-xs">SETUP.md</code>:
          </p>

          <ol className="space-y-3 text-sm">
            <li className="flex items-start gap-3">
              <Database className="w-4 h-4 text-slate-blue mt-0.5 shrink-0" />
              <span>
                Crie um projeto gratuito no <strong>Supabase</strong> e execute o arquivo{" "}
                <code className="px-1 py-0.5 rounded bg-subtle text-xs">
                  supabase/migrations/001_initial_schema.sql
                </code>{" "}
                no SQL Editor.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <KeyRound className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
              <span>
                Copie <code className="px-1 py-0.5 rounded bg-subtle text-xs">.env.example</code> para{" "}
                <code className="px-1 py-0.5 rounded bg-subtle text-xs">.env.local</code> e preencha{" "}
                <code className="px-1 py-0.5 rounded bg-subtle text-xs">NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
                <code className="px-1 py-0.5 rounded bg-subtle text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Terminal className="w-4 h-4 text-amber-timer mt-0.5 shrink-0" />
              <span>
                Reinicie o servidor com <code className="px-1 py-0.5 rounded bg-subtle text-xs">npm run dev</code> e recarregue esta página.
              </span>
            </li>
          </ol>
        </div>
      </main>
    );
  }

  return <AppShell>{children}</AppShell>;
}
