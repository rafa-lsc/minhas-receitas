"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChefHat,
  BookOpen,
  User,
  Plus,
  FilePlus2,
  ClipboardPaste,
} from "lucide-react";
import { ModalDialog } from "@/components/modal-dialog";
import { BrandLogo } from "@/components/brand-logo";
import { TimerProvider } from "@/components/timer-provider";
import {
  NetworkStatusProvider,
  useNetworkStatus,
} from "@/components/network-status-provider";
import {
  cookbooksQueryOptions,
  profileQueryOptions,
  recipesQueryOptions,
} from "@/lib/queries/app-queries";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Receitas",
    desktopIcon: ChefHat,
    mobileSvg: "/icons/chef-toque.svg",
  },
  {
    href: "/livros",
    label: "Livros",
    desktopIcon: BookOpen,
    mobileSvg: "/icons/open-book.svg",
  },
  {
    href: "/perfil",
    label: "Perfil",
    desktopIcon: User,
    mobileSvg: "/icons/profile.svg",
  },
];

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isOnline } = useNetworkStatus();
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  // Pré-carrega rotas e dados das 3 abas em segundo plano para troca instantânea
  useEffect(() => {
    for (const item of NAV_ITEMS) {
      router.prefetch(item.href);
    }

    if (!isOnline) return;

    const timer = window.setTimeout(() => {
      void queryClient.prefetchQuery(recipesQueryOptions());
      void queryClient.prefetchQuery(cookbooksQueryOptions());
      void queryClient.prefetchQuery(profileQueryOptions());
    }, 120);

    return () => window.clearTimeout(timer);
  }, [router, queryClient, isOnline]);

  function prefetchTab(href: string) {
    router.prefetch(href);
    if (!isOnline) return;
    if (href === "/") {
      void queryClient.prefetchQuery(recipesQueryOptions());
    } else if (href === "/livros") {
      void queryClient.prefetchQuery(cookbooksQueryOptions());
    } else if (href === "/perfil") {
      void queryClient.prefetchQuery(profileQueryOptions());
    }
  }

  function isNavActive(href: string) {
    if (pendingHref !== null) {
      return pendingHref === href;
    }
    return href === "/"
      ? pathname === "/" || pathname.startsWith("/receitas/")
      : pathname.startsWith(href);
  }

  const hideMobileFab = pathname.startsWith("/receitas/");

  return (
    <div className="min-h-dvh bg-canvas text-ink md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-border-subtle md:bg-surface md:sticky md:top-0 md:h-dvh p-5 justify-between">
        <div className="space-y-8">
          <Link href="/" className="flex items-center gap-3 group">
            <BrandLogo className="w-10 h-10 transition-transform group-hover:scale-105" />
            <span className="font-bold text-lg tracking-tight text-ink">
              Minhas Receitas
            </span>
          </Link>

          <nav aria-label="Navegação principal" className="space-y-1.5">
            {NAV_ITEMS.map(({ href, label, desktopIcon: Icon }) => {
              const active = isNavActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  prefetch={true}
                  onMouseEnter={() => prefetchTab(href)}
                  onFocus={() => prefetchTab(href)}
                  onClick={() => {
                    if (pathname !== href) setPendingHref(href);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors ${
                    active
                      ? "bg-tint text-brand font-semibold"
                      : "text-ink-muted font-medium hover:text-ink hover:bg-tint/60"
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2 : 1.75} />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setCreateSheetOpen(true)}
          disabled={!isOnline}
          title={
            isOnline
              ? "Adicionar nova receita"
              : "Criação indisponível no modo offline"
          }
          className="w-full min-h-11 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Plus className="w-5 h-5" strokeWidth={2.25} />
          Nova receita
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 pb-28 md:pb-10">{children}</div>

      {/* Mobile Floating Action Button (+) — visível apenas online e nas telas de listagem */}
      {!hideMobileFab && isOnline && (
        <button
          type="button"
          onClick={() => setCreateSheetOpen(true)}
          aria-label="Adicionar nova receita"
          className="md:hidden fixed right-5 bottom-[104px] z-30 w-14 h-14 rounded-2xl bg-brand hover:bg-brand-hover text-white ring-2 ring-canvas shadow-lg shadow-brand/30 flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
        >
          <Plus className="w-6 h-6" strokeWidth={2.25} />
        </button>
      )}

      {/* Mobile Bottom Navigation Bar (Figma: #2F5AD9, cantos superiores arredondados, ícones brancos) */}
      <nav
        aria-label="Navegação inferior"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-brand-nav rounded-t-[8px] shadow-[0_-4px_20px_rgba(9,61,89,0.16)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3 max-w-md mx-auto px-3 py-2.5">
          {NAV_ITEMS.map(({ href, label, mobileSvg }) => {
            const active = isNavActive(href);
            return (
              <Link
                key={href}
                href={href}
                prefetch={true}
                onTouchStart={() => prefetchTab(href)}
                onMouseEnter={() => prefetchTab(href)}
                onClick={() => {
                  if (pathname !== href) setPendingHref(href);
                }}
                aria-current={active ? "page" : undefined}
                className={`min-h-[64px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all ${
                  active
                    ? "bg-white/15 text-white opacity-100"
                    : "text-white opacity-80 hover:opacity-100"
                }`}
              >
                <span className="w-10 h-10 flex items-center justify-center">
                  <img
                    src={mobileSvg}
                    alt=""
                    aria-hidden="true"
                    className="block max-w-none"
                  />
                </span>
                <span className="text-[14px] leading-[20px] font-semibold tracking-normal text-white">
                  {label}
                </span>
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
            className="w-full p-4 rounded-2xl border border-border-subtle bg-canvas hover:bg-tint/60 text-left flex items-start gap-3.5 transition-colors cursor-pointer"
          >
            <span className="w-11 h-11 rounded-xl bg-tint text-brand flex items-center justify-center shrink-0">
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
            className="w-full p-4 rounded-2xl border border-border-subtle bg-canvas hover:bg-tint/60 text-left flex items-start gap-3.5 transition-colors cursor-pointer"
          >
            <span className="w-11 h-11 rounded-xl bg-tint text-ink flex items-center justify-center shrink-0">
              <FilePlus2 className="w-5 h-5" strokeWidth={1.75} />
            </span>
            <div>
              <p className="font-semibold text-sm text-ink">Criar do zero</p>
              <p className="text-xs text-ink-muted mt-0.5">
                Formulário rápido com medidas estruturadas, foto de capa, dificuldade e referências.
              </p>
            </div>
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <NetworkStatusProvider>
      <TimerProvider>
        <AppShellInner>{children}</AppShellInner>
      </TimerProvider>
    </NetworkStatusProvider>
  );
}
