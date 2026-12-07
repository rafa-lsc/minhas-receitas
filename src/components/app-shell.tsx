"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  FolderHeart,
  User,
  Plus,
  FilePlus2,
  ClipboardPaste,
} from "lucide-react";
import { ModalDialog } from "@/components/modal-dialog";

const NAV_ITEMS = [
  { href: "/", label: "Receitas", icon: BookOpen },
  { href: "/livros", label: "Livros", icon: FolderHeart },
  { href: "/perfil", label: "Perfil", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [createSheetOpen, setCreateSheetOpen] = useState(false);

  const isEditorRoute =
    pathname.startsWith("/receitas/nova") || pathname.endsWith("/editar");

  return (
    <div className="min-h-dvh bg-canvas text-ink md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:border-r md:border-border-subtle md:bg-surface md:sticky md:top-0 md:h-dvh p-5 justify-between">
        <div className="space-y-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-terracotta text-white flex items-center justify-center shadow-2xs">
              <BookOpen className="w-5 h-5" strokeWidth={1.75} />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">
              Minhas Receitas
            </span>
          </Link>

          <nav aria-label="Navegação principal" className="space-y-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? "bg-terracotta/12 text-terracotta"
                      : "text-ink-muted hover:text-ink hover:bg-subtle"
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={1.75} />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setCreateSheetOpen(true)}
          className="w-full min-h-11 px-4 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
        >
          <Plus className="w-5 h-5" strokeWidth={2} />
          Nova receita
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 pb-24 md:pb-10">{children}</div>

      {/* Mobile Floating Action Button (+) */}
      {!isEditorRoute && (
        <button
          type="button"
          onClick={() => setCreateSheetOpen(true)}
          aria-label="Adicionar nova receita"
          className="md:hidden fixed right-5 bottom-22 z-30 w-14 h-14 rounded-2xl bg-terracotta hover:bg-terracotta-hover text-white shadow-lg flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
        >
          <Plus className="w-6 h-6" strokeWidth={2.25} />
        </button>
      )}

      {/* Mobile Minimalist 3-item Bottom Bar */}
      <nav
        aria-label="Navegação inferior"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-surface/95 backdrop-blur-md border-t border-border-subtle px-4 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3 max-w-md mx-auto">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`min-h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                  active ? "text-terracotta" : "text-ink-muted"
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.1 : 1.75} />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Bottom Sheet: Nova Receita */}
      <ModalDialog
        open={createSheetOpen}
        onClose={() => setCreateSheetOpen(false)}
        title="Adicionar receita"
        variant="sheet"
      >
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              setCreateSheetOpen(false);
              router.push("/receitas/nova?modo=colar");
            }}
            className="w-full p-4 rounded-2xl border border-border-subtle bg-canvas hover:bg-subtle text-left flex items-start gap-3.5 transition-colors cursor-pointer"
          >
            <span className="w-11 h-11 rounded-xl bg-terracotta/12 text-terracotta flex items-center justify-center shrink-0">
              <ClipboardPaste className="w-5 h-5" strokeWidth={1.75} />
            </span>
            <div>
              <p className="font-semibold text-sm text-ink">Colar texto livre</p>
              <p className="text-xs text-ink-muted mt-0.5">
                Cole direto do bloco de notas ou WhatsApp e separamos ingredientes e passos automaticamente.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateSheetOpen(false);
              router.push("/receitas/nova");
            }}
            className="w-full p-4 rounded-2xl border border-border-subtle bg-canvas hover:bg-subtle text-left flex items-start gap-3.5 transition-colors cursor-pointer"
          >
            <span className="w-11 h-11 rounded-xl bg-slate-blue/12 text-slate-blue flex items-center justify-center shrink-0">
              <FilePlus2 className="w-5 h-5" strokeWidth={1.75} />
            </span>
            <div>
              <p className="font-semibold text-sm text-ink">Criar do zero</p>
              <p className="text-xs text-ink-muted mt-0.5">
                Formulário rápido com medidas estruturadas, foto de capa e tags.
              </p>
            </div>
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
