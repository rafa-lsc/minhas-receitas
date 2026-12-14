"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Users, Utensils, Crown, Pencil, Eye } from "lucide-react";
import type { CookbookRole } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { ModalDialog } from "@/components/modal-dialog";
import { useNetworkStatus } from "@/components/network-status-provider";
import {
  cookbooksQueryOptions,
  queryKeys,
  type CookbookSummary,
} from "@/lib/queries/app-queries";

export type { CookbookSummary };

const ROLE_BADGE: Record<
  CookbookRole,
  { label: string; icon: typeof Crown }
> = {
  owner: { label: "Dono", icon: Crown },
  editor: { label: "Editor", icon: Pencil },
  viewer: { label: "Leitor", icon: Eye },
};

export function CookbooksListView({
  initialCookbooks,
}: {
  initialCookbooks?: CookbookSummary[];
} = {}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isOnline } = useNetworkStatus();
  const { data: cookbooksData, isPending } = useQuery({
    ...cookbooksQueryOptions(),
    initialData: initialCookbooks,
  });
  const cookbooks = cookbooksData ?? [];
  const showSkeleton = isPending && cookbooksData === undefined;
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateCookbook(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !isOnline) return;

    setSaving(true);
    setError(null);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Sessão expirada. Faça login novamente.");

      const { data, error: insertError } = await supabase
        .from("cookbooks")
        .insert({
          owner_id: user.id,
          title: title.trim(),
          description: description.trim(),
        })
        .select("id")
        .single();

      if (insertError || !data) {
        throw insertError ?? new Error("Não foi possível criar o livro.");
      }

      setCreateOpen(false);
      setTitle("");
      setDescription("");
      void queryClient.invalidateQueries({ queryKey: queryKeys.cookbooks() });
      router.push(`/livros/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao criar livro colaborativo."
      );
      setSaving(false);
    }
  }

  return (
    <div className="md:max-w-4xl md:mx-auto md:px-6 md:pt-6 space-y-5">
      <header className="bg-hero-gradient px-5 py-6 md:rounded-[24px] flex items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Livros de Receitas
          </h1>
          <p className="text-xs sm:text-sm text-white/85">
            Organize suas receitas em coleções
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          disabled={!isOnline}
          className="min-h-10 px-3.5 rounded-full bg-white hover:bg-white/90 text-[#093D59] text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs shrink-0 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4 text-brand" strokeWidth={2.5} />
          Novo livro
        </button>
      </header>

      <div className="px-5 md:px-0">
        {showSkeleton ? (
          <ul
            className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
            aria-busy="true"
            aria-label="Carregando livros"
          >
            {[0, 1, 2, 3].map((item) => (
              <li
                key={item}
                className="rounded-2xl bg-surface border border-border-subtle p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 rounded-xl bg-tint animate-pulse" />
                  <div className="w-16 h-6 rounded-full bg-tint animate-pulse" />
                </div>
                <div className="space-y-2">
                  <div className="h-5 w-2/3 rounded-lg bg-tint animate-pulse" />
                  <div className="h-3.5 w-full rounded-lg bg-tint/70 animate-pulse" />
                </div>
                <div className="flex gap-4 pt-1">
                  <div className="h-3.5 w-20 rounded-lg bg-tint/70 animate-pulse" />
                  <div className="h-3.5 w-20 rounded-lg bg-tint/70 animate-pulse" />
                </div>
              </li>
            ))}
          </ul>
        ) : cookbooks.length === 0 ? (
          <section className="bg-surface border border-border-subtle rounded-3xl p-8 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-tint text-brand flex items-center justify-center">
              <BookOpen className="w-7 h-7" strokeWidth={1.75} />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-xl font-bold tracking-tight text-ink">
                Crie seu primeiro livro de receitas
              </h2>
              <p className="text-sm text-ink-muted">
                Reúna receitas em um livro e convide pessoas por link como <strong>Editor</strong> ou <strong>Leitor</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              disabled={!isOnline}
              className="min-h-11 px-5 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Criar livro
            </button>
          </section>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {cookbooks.map((book) => {
              const badge = ROLE_BADGE[book.myRole];
              const RoleIcon = badge.icon;

              return (
                <li key={book.id}>
                  <Link
                    href={`/livros/${book.id}`}
                    className="block rounded-2xl bg-surface border border-border-subtle hover:border-brand/45 hover:shadow-xs p-5 space-y-3 transition-all h-full"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-11 h-11 rounded-xl bg-tint text-brand flex items-center justify-center shrink-0">
                        <BookOpen className="w-5 h-5" strokeWidth={1.75} />
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tint text-brand text-[11px] font-semibold">
                        <RoleIcon className="w-3 h-3" />
                        {badge.label}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h2 className="text-lg font-bold tracking-tight text-ink line-clamp-1">
                        {book.title}
                      </h2>
                      {book.description && (
                        <p className="text-xs italic text-ink-muted line-clamp-2">
                          {book.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-4 pt-1 text-xs font-medium text-ink-muted tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Utensils className="w-3.5 h-3.5 text-brand" />
                        {book.recipeCount}{" "}
                        {book.recipeCount === 1 ? "receita" : "receitas"}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-brand" />
                        {book.memberCount}{" "}
                        {book.memberCount === 1 ? "membro" : "membros"}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Novo livro colaborativo"
        variant="sheet"
      >
        <form onSubmit={handleCreateCookbook} className="space-y-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-ink-muted">
              Nome do livro *
            </span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Receitas da Família"
              className="w-full min-h-11 px-3.5 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-ink-muted">
              Descrição (opcional)
            </span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Clássicos de domingo, sobremesas e receitas da vó..."
              className="w-full p-3 rounded-xl border border-border-subtle bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </label>

          {error && (
            <p className="text-xs rounded-xl px-3.5 py-2.5 bg-danger/10 text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || !title.trim()}
            className="w-full min-h-11 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? "Criando..." : "Criar livro"}
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
