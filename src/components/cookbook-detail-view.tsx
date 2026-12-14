"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { nanoid } from "nanoid";
import {
  ChevronLeft,
  Plus,
  Trash2,
  Link2,
  Copy,
  Check,
  UserMinus,
  LogOut,
  Clock,
  Utensils,
  MessageCircle,
  ShieldCheck,
  Search,
} from "lucide-react";
import type {
  Cookbook,
  CookbookInvite,
  CookbookMember,
  CookbookRole,
  Recipe,
} from "@/types/database";
import { createClient, getCoverPublicUrl } from "@/lib/supabase/client";
import { ModalDialog } from "@/components/modal-dialog";
import { useNetworkStatus } from "@/components/network-status-provider";
import { formatYieldText } from "@/lib/share/format-whatsapp";
import { queryKeys } from "@/lib/queries/app-queries";

interface CookbookDetailViewProps {
  cookbook: Cookbook;
  myRole: CookbookRole;
  currentUserId: string;
  initialRecipes: Recipe[];
  myOwnRecipes: Array<Pick<Recipe, "id" | "title" | "cover_image_path" | "prep_time_min" | "servings" | "yield_unit">>;
  initialMembers: CookbookMember[];
  initialInvites: CookbookInvite[];
}

const ROLE_LABELS: Record<CookbookRole, string> = {
  owner: "Dono",
  editor: "Editor",
  viewer: "Leitor",
};

export function CookbookDetailView({
  cookbook,
  myRole,
  currentUserId,
  initialRecipes,
  myOwnRecipes,
  initialMembers,
  initialInvites,
}: CookbookDetailViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isOnline } = useNetworkStatus();

  const [activeTab, setActiveTab] = useState<"recipes" | "members">("recipes");
  const [recipes, setRecipes] = useState<Recipe[]>(initialRecipes);
  const [members, setMembers] = useState<CookbookMember[]>(initialMembers);
  const [invites, setInvites] = useState<CookbookInvite[]>(initialInvites);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [recipeSearch, setRecipeSearch] = useState("");
  const [addingId, setAddingId] = useState<string | null>(null);

  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("editor");
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isOwner = myRole === "owner";
  const canEdit = myRole === "owner" || myRole === "editor";

  const linkedIds = new Set(recipes.map((r) => r.id));
  const availableToAdd = myOwnRecipes.filter(
    (r) =>
      !linkedIds.has(r.id) &&
      (!recipeSearch.trim() ||
        r.title.toLowerCase().includes(recipeSearch.trim().toLowerCase()))
  );

  async function handleAddRecipe(recipeId: string) {
    if (!isOnline) return;
    setAddingId(recipeId);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("cookbook_recipes").insert({
        cookbook_id: cookbook.id,
        recipe_id: recipeId,
        added_by: currentUserId,
      });
      if (error) throw error;

      const added = myOwnRecipes.find((r) => r.id === recipeId);
      if (added) {
        setRecipes((prev) => [
          {
            id: added.id,
            owner_id: currentUserId,
            title: added.title,
            description: "",
            cover_image_path: added.cover_image_path,
            servings: added.servings,
            yield_unit: added.yield_unit,
            prep_time_min: added.prep_time_min,
            difficulty: null,
            reference_urls: [],
            tags: [],
            visibility: "private",
            share_token: null,
            cloned_from_id: null,
            original_author_name: null,
            created_at: "",
            updated_at: "",
          },
          ...prev,
        ]);
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.cookbooks() });
      router.refresh();
    } catch {
      setFeedback("Não foi possível adicionar a receita ao livro.");
    } finally {
      setAddingId(null);
    }
  }

  async function handleRemoveRecipe(recipeId: string) {
    if (!canEdit || !isOnline) return;
    if (!confirm("Remover esta receita do livro? (A cópia pessoal do autor continua intacta.)")) {
      return;
    }
    const supabase = createClient();
    const { error } = await supabase
      .from("cookbook_recipes")
      .delete()
      .eq("cookbook_id", cookbook.id)
      .eq("recipe_id", recipeId);

    if (!error) {
      setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
      void queryClient.invalidateQueries({ queryKey: queryKeys.cookbooks() });
      router.refresh();
    } else {
      setFeedback("Não foi possível remover a receita.");
    }
  }

  async function handleCreateInvite() {
    if (!isOwner || !isOnline) return;
    setCreatingInvite(true);
    setFeedback(null);
    try {
      const supabase = createClient();
      const token = nanoid(12);
      const { data, error } = await supabase
        .from("cookbook_invites")
        .insert({
          cookbook_id: cookbook.id,
          token,
          role: inviteRole,
          created_by: currentUserId,
        })
        .select("*")
        .single();

      if (error || !data) throw error ?? new Error("Erro ao gerar convite.");
      setInvites((prev) => [data as CookbookInvite, ...prev]);
    } catch {
      setFeedback("Não foi possível gerar o link de convite.");
    } finally {
      setCreatingInvite(false);
    }
  }

  async function handleRevokeInvite(inviteId: string) {
    if (!isOwner || !isOnline) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("cookbook_invites")
      .update({ is_active: false })
      .eq("id", inviteId);

    if (!error) {
      setInvites((prev) => prev.filter((inv) => inv.id !== inviteId));
    }
  }

  async function handleChangeMemberRole(
    userId: string,
    newRole: "editor" | "viewer"
  ) {
    if (!isOwner || !isOnline) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("cookbook_members")
      .update({ role: newRole })
      .eq("cookbook_id", cookbook.id)
      .eq("user_id", userId);

    if (!error) {
      setMembers((prev) =>
        prev.map((m) => (m.user_id === userId ? { ...m, role: newRole } : m))
      );
    }
  }

  async function handleRemoveMember(userId: string) {
    if (!isOwner || !isOnline) return;
    if (!confirm("Remover este membro do livro?")) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("cookbook_members")
      .delete()
      .eq("cookbook_id", cookbook.id)
      .eq("user_id", userId);

    if (!error) {
      setMembers((prev) => prev.filter((m) => m.user_id !== userId));
      void queryClient.invalidateQueries({ queryKey: queryKeys.cookbooks() });
    }
  }

  async function handleLeaveCookbook() {
    if (isOwner || !isOnline) return;
    if (!confirm("Deseja sair deste livro colaborativo?")) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("cookbook_members")
      .delete()
      .eq("cookbook_id", cookbook.id)
      .eq("user_id", currentUserId);

    if (!error) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cookbooks() });
      router.push("/livros");
      router.refresh();
    }
  }

  async function handleDeleteCookbook() {
    if (!isOwner || !isOnline) return;
    if (
      !confirm(
        "Excluir este livro colaborativo? As receitas continuam salvas nas contas de cada autor."
      )
    ) {
      return;
    }
    const supabase = createClient();
    const { error } = await supabase
      .from("cookbooks")
      .delete()
      .eq("id", cookbook.id);

    if (!error) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cookbooks() });
      router.push("/livros");
      router.refresh();
    }
  }

  function getInviteUrl(token: string) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/convite/${token}`;
  }

  async function handleCopyInvite(token: string) {
    try {
      await navigator.clipboard.writeText(getInviteUrl(token));
      setCopiedToken(token);
      setTimeout(() => setCopiedToken(null), 1800);
    } catch {
      setFeedback("Não foi possível copiar o link.");
    }
  }

  function handleShareInviteWhatsApp(inv: CookbookInvite) {
    const roleLabel = inv.role === "editor" ? "Editor" : "Leitor";
    const text = `Você foi convidado como *${roleLabel}* para o livro de receitas *${cookbook.title}*!\n\nEntre pelo link: ${getInviteUrl(inv.token)}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({ title: cookbook.title, text }).catch(() => {});
      return;
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  const activeInvites = invites.filter((i) => i.is_active);

  return (
    <div className="md:max-w-4xl md:mx-auto md:px-6 md:pt-6">
      {/* Cabeçalho Hero com abas estilo fichário */}
      <header className="bg-hero-gradient px-5 pt-5 pb-0 md:rounded-t-[24px] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/livros"
            className="bg-white hover:bg-white/90 text-[#093D59] rounded-full px-3 py-1.5 text-[13px] leading-[18px] font-semibold inline-flex items-center gap-1 shadow-2xs transition-colors"
          >
            <ChevronLeft className="w-4 h-4 -ml-1" strokeWidth={2.25} />
            Livros
          </Link>

          <span className="bg-white text-[#093D59] rounded-full px-3 py-1.5 text-[13px] leading-[18px] font-semibold shadow-2xs">
            {ROLE_LABELS[myRole]}
          </span>
        </div>

        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            {cookbook.title}
          </h1>
          {cookbook.description && (
            <p className="text-sm italic text-white/90">
              {cookbook.description}
            </p>
          )}
        </div>

        <div role="tablist" className="pt-2 flex items-end">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "recipes"}
            onClick={() => setActiveTab("recipes")}
            className={`h-[38px] px-4 text-[14px] leading-[20px] font-semibold transition-colors cursor-pointer ${
              activeTab === "recipes"
                ? "bg-canvas text-brand rounded-t-[10px] z-10"
                : "bg-transparent text-white border border-b-0 border-border-on-hero rounded-t-[9px] hover:bg-white/10"
            }`}
          >
            Receitas ({recipes.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "members"}
            onClick={() => setActiveTab("members")}
            className={`h-[38px] px-4 -ml-px text-[14px] leading-[20px] font-semibold transition-colors cursor-pointer ${
              activeTab === "members"
                ? "bg-canvas text-brand rounded-t-[10px] z-10"
                : "bg-transparent text-white border border-b-0 border-border-on-hero rounded-t-[9px] hover:bg-white/10"
            }`}
          >
            Membros ({members.length})
          </button>
        </div>
      </header>

      {/* Corpo */}
      <div className="bg-canvas px-5 pt-5 pb-10 md:px-8 md:pt-7 md:rounded-b-[24px] md:border md:border-t-0 md:border-border-subtle space-y-5">
        {feedback && (
          <p className="text-xs rounded-xl px-4 py-2.5 bg-danger/10 text-danger">
            {feedback}
          </p>
        )}

        {activeTab === "recipes" ? (
          <section className="space-y-4">
            {canEdit && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  disabled={!isOnline}
                  className="min-h-10 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar receita ao livro
                </button>
              </div>
            )}

            {recipes.length === 0 ? (
              <div className="bg-surface border border-border-subtle rounded-2xl p-8 text-center space-y-2">
                <p className="text-base font-bold text-ink">
                  Nenhuma receita neste livro ainda
                </p>
                <p className="text-xs text-ink-muted">
                  {canEdit
                    ? "Clique em “Adicionar receita ao livro” para incluir suas receitas aqui."
                    : "O dono ou editores ainda não adicionaram receitas."}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {recipes.map((recipe) => {
                  const cover = getCoverPublicUrl(recipe.cover_image_path);
                  return (
                    <li
                      key={recipe.id}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-surface border border-border-subtle hover:border-brand/40 transition-colors"
                    >
                      <Link
                        href={`/receitas/${recipe.id}`}
                        className="flex items-center gap-3.5 flex-1 min-w-0"
                      >
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-tint shrink-0 flex items-center justify-center">
                          {cover ? (
                            <img
                              src={cover}
                              alt={recipe.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xl font-bold text-brand/75">
                              {recipe.title.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <h2 className="text-base font-bold text-ink truncate">
                            {recipe.title}
                          </h2>
                          <div className="flex items-center gap-3 text-xs text-ink-muted tabular-nums">
                            {recipe.prep_time_min ? (
                              <span className="inline-flex items-center gap-1 text-brand font-semibold">
                                <Clock className="w-3.5 h-3.5" />
                                {recipe.prep_time_min} min
                              </span>
                            ) : null}
                            <span className="inline-flex items-center gap-1">
                              <Utensils className="w-3.5 h-3.5 text-brand" />
                              {formatYieldText(
                                recipe.servings,
                                recipe.yield_unit
                              )}
                            </span>
                          </div>
                        </div>
                      </Link>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRecipe(recipe.id)}
                          disabled={!isOnline}
                          aria-label="Remover receita do livro"
                          className="w-9 h-9 rounded-xl hover:bg-danger/10 text-ink-muted hover:text-danger flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : (
          <section className="space-y-6">
            {/* Gerar e gerenciar convites (somente dono) */}
            {isOwner && (
              <div className="rounded-2xl border border-border-subtle bg-surface p-4 space-y-4">
                <div className="space-y-0.5">
                  <h2 className="text-base font-bold text-ink flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-brand" />
                    Convites por link
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Envie o link no grupo do WhatsApp. Você pode revogar qualquer link quando quiser.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as "editor" | "viewer")
                    }
                    aria-label="Papel do convite"
                    className="h-10 px-3 rounded-xl border border-border-subtle bg-canvas text-ink text-xs font-semibold"
                  >
                    <option value="editor">Editor (adiciona e edita)</option>
                    <option value="viewer">Leitor (apenas visualiza)</option>
                  </select>

                  <button
                    type="button"
                    onClick={handleCreateInvite}
                    disabled={creatingInvite || !isOnline}
                    className="h-10 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    {creatingInvite ? "Gerando..." : "Gerar link de convite"}
                  </button>
                </div>

                {activeInvites.length > 0 && (
                  <ul className="space-y-2.5 pt-1">
                    {activeInvites.map((inv) => (
                      <li
                        key={inv.id}
                        className="rounded-xl bg-tint/60 border border-border-subtle p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface text-brand text-[11px] font-bold">
                            <ShieldCheck className="w-3 h-3" />
                            Convite de {inv.role === "editor" ? "Editor" : "Leitor"}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRevokeInvite(inv.id)}
                            disabled={!isOnline}
                            className="text-[11px] font-semibold text-danger hover:underline cursor-pointer"
                          >
                            Revogar link
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            readOnly
                            value={getInviteUrl(inv.token)}
                            className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-surface border border-border-subtle text-xs text-ink truncate"
                          />
                          <button
                            type="button"
                            onClick={() => handleCopyInvite(inv.token)}
                            className="h-8 px-2.5 rounded-lg bg-brand text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            {copiedToken === inv.token ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copiar
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShareInviteWhatsApp(inv)}
                            aria-label="Enviar convite no WhatsApp"
                            className="h-8 w-8 rounded-lg bg-surface border border-border-subtle hover:bg-tint text-brand flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Lista de membros */}
            <div className="space-y-3">
              <h2 className="text-base font-bold text-ink">
                Participantes ({members.length})
              </h2>

              <ul className="space-y-2">
                {members.map((member) => {
                  const name =
                    member.profiles?.display_name || "Cozinheiro";
                  const isMe = member.user_id === currentUserId;
                  return (
                    <li
                      key={member.user_id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface border border-border-subtle"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-tint text-brand font-bold text-sm flex items-center justify-center shrink-0">
                          {name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {name} {isMe && <span className="text-xs text-ink-muted">(você)</span>}
                          </p>
                          <p className="text-[11px] text-ink-muted">
                            {ROLE_LABELS[member.role]}
                          </p>
                        </div>
                      </div>

                      {isOwner && member.role !== "owner" && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <select
                            value={member.role}
                            disabled={!isOnline}
                            onChange={(e) =>
                              handleChangeMemberRole(
                                member.user_id,
                                e.target.value as "editor" | "viewer"
                              )
                            }
                            aria-label={`Papel de ${name}`}
                            className="h-8 px-2 rounded-lg border border-border-subtle bg-canvas text-xs font-semibold text-ink"
                          >
                            <option value="editor">Editor</option>
                            <option value="viewer">Leitor</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => handleRemoveMember(member.user_id)}
                            disabled={!isOnline}
                            aria-label={`Remover ${name}`}
                            className="w-8 h-8 rounded-lg hover:bg-danger/10 text-ink-muted hover:text-danger flex items-center justify-center cursor-pointer"
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Ação de saída ou exclusão */}
            <div className="pt-2 border-t border-border-subtle">
              {isOwner ? (
                <button
                  type="button"
                  onClick={handleDeleteCookbook}
                  disabled={!isOnline}
                  className="min-h-10 px-4 rounded-xl border border-danger/30 text-danger hover:bg-danger/10 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-45"
                >
                  <Trash2 className="w-4 h-4" />
                  Excluir livro colaborativo
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLeaveCookbook}
                  disabled={!isOnline}
                  className="min-h-10 px-4 rounded-xl border border-danger/30 text-danger hover:bg-danger/10 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-45"
                >
                  <LogOut className="w-4 h-4" />
                  Sair deste livro
                </button>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Modal: Adicionar receita ao livro */}
      <ModalDialog
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Adicionar receita ao livro"
        variant="sheet"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={recipeSearch}
              onChange={(e) => setRecipeSearch(e.target.value)}
              placeholder="Filtrar suas receitas..."
              className="w-full min-h-10 pl-9 pr-3 rounded-xl border border-border-subtle bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>

          {availableToAdd.length === 0 ? (
            <p className="text-xs text-ink-muted text-center py-4">
              Todas as suas receitas já estão neste livro (ou nenhum resultado encontrado).
            </p>
          ) : (
            <ul className="space-y-2 max-h-72 overflow-y-auto">
              {availableToAdd.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-border-subtle bg-canvas"
                >
                  <span className="text-sm font-semibold text-ink truncate">
                    {r.title}
                  </span>
                  <button
                    type="button"
                    disabled={addingId === r.id}
                    onClick={() => handleAddRecipe(r.id)}
                    className="h-8 px-3 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {addingId === r.id ? "..." : "Adicionar"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </ModalDialog>
    </div>
  );
}
