"use client";

import { useState } from "react";
import { nanoid } from "nanoid";
import {
  Link2,
  Copy,
  Check,
  MessageCircle,
  Image as ImageIcon,
  ExternalLink,
  Share2,
  Download,
} from "lucide-react";
import type { Recipe, RecipeVisibility } from "@/types/database";
import { ModalDialog } from "@/components/modal-dialog";
import { createClient } from "@/lib/supabase/client";
import { formatRecipeForWhatsApp } from "@/lib/share/format-whatsapp";

interface ShareRecipeDialogProps {
  open: boolean;
  onClose: () => void;
  recipe: Recipe;
  desiredServings: number;
  isOwner: boolean;
  isOnline: boolean;
  publicToken?: string | null;
  onVisibilityChange?: (visibility: RecipeVisibility, token: string | null) => void;
}

export function ShareRecipeDialog({
  open,
  onClose,
  recipe,
  desiredServings,
  isOwner,
  isOnline,
  publicToken,
  onVisibilityChange,
}: ShareRecipeDialogProps) {
  const [visibility, setVisibility] = useState<RecipeVisibility>(
    recipe.visibility
  );
  const [shareToken, setShareToken] = useState<string | null>(
    publicToken ?? recipe.share_token
  );
  const [togglingLink, setTogglingLink] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [generatingCard, setGeneratingCard] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isUnlisted = visibility === "unlisted" && Boolean(shareToken);
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const shareUrl = isUnlisted && shareToken ? `${origin}/r/${shareToken}` : null;
  const cardEndpoint = publicToken
    ? `/api/r/${publicToken}/card`
    : `/api/recipes/${recipe.id}/card`;

  async function handleToggleLink() {
    if (!isOwner || !isOnline) return;
    setTogglingLink(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const nextVisibility: RecipeVisibility = isUnlisted
        ? "private"
        : "unlisted";
      const nextToken = shareToken || nanoid(10);

      const { error } = await supabase
        .from("recipes")
        .update({
          visibility: nextVisibility,
          share_token: nextToken,
        })
        .eq("id", recipe.id);

      if (error) throw error;

      setVisibility(nextVisibility);
      setShareToken(nextToken);
      onVisibilityChange?.(nextVisibility, nextToken);
    } catch {
      setFeedback("Não foi possível atualizar o link de compartilhamento.");
    } finally {
      setTogglingLink(false);
    }
  }

  async function handleCopyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setFeedback("Não foi possível copiar o link.");
    }
  }

  async function handleCopyWhatsAppText() {
    const text = formatRecipeForWhatsApp({
      recipe,
      desiredServings,
      shareUrl,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 1800);
    } catch {
      setFeedback("Não foi possível copiar o texto.");
    }
  }

  async function handleShareWhatsApp() {
    const text = formatRecipeForWhatsApp({
      recipe,
      desiredServings,
      shareUrl,
    });

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: recipe.title,
          text,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  async function handleCardImage(mode: "download" | "share") {
    if (!isOnline) {
      setFeedback("Gerar card de imagem requer conexão com a internet.");
      return;
    }

    setGeneratingCard(true);
    setFeedback(null);
    try {
      const res = await fetch(cardEndpoint);
      if (!res.ok) throw new Error("Erro ao gerar imagem");
      const blob = await res.blob();
      const safeName =
        recipe.title
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "receita";
      const fileName = `${safeName}.png`;

      if (mode === "share" && typeof navigator !== "undefined" && navigator.share) {
        const file = new File([blob], fileName, { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: recipe.title,
            files: [file],
          });
          return;
        }
      }

      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setFeedback("Não foi possível gerar o card de imagem agora.");
      }
    } finally {
      setGeneratingCard(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Compartilhar receita"
      variant="sheet"
    >
      <div className="space-y-4">
        {/* 1. Link compartilhável (somente dono) */}
        {isOwner && (
          <section className="rounded-2xl border border-border-subtle bg-canvas p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-tint text-brand flex items-center justify-center shrink-0">
                  <Link2 className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">
                    Link compartilhável
                  </p>
                  <p className="text-xs text-ink-muted">
                    Quem tiver o link pode ver sem conta e salvar uma cópia.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isUnlisted}
                disabled={togglingLink || !isOnline}
                onClick={handleToggleLink}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
                  isUnlisted ? "bg-brand" : "bg-border-subtle"
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    isUnlisted ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            {isUnlisted && shareUrl && (
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  aria-label="Link público da receita"
                  className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-tint/70 border border-border-subtle text-xs text-ink font-medium truncate"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="h-9 px-3 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {copiedLink ? (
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
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir link público"
                  className="w-9 h-9 rounded-lg border border-border-subtle hover:bg-tint text-ink flex items-center justify-center shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </section>
        )}

        {/* 2. WhatsApp Texto Formatado */}
        <section className="rounded-2xl border border-border-subtle bg-canvas p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-tint text-brand flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" strokeWidth={2} />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">
                Enviar para WhatsApp
              </p>
              <p className="text-xs text-ink-muted">
                Texto formatado já ajustado para{" "}
                <strong className="text-ink">
                  {desiredServings} {recipe.yield_unit || "porções"}
                </strong>
                .
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="min-h-10 px-3 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              Enviar agora
            </button>
            <button
              type="button"
              onClick={handleCopyWhatsAppText}
              className="min-h-10 px-3 rounded-xl border border-border-subtle bg-surface hover:bg-tint text-ink text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedText ? (
                <>
                  <Check className="w-3.5 h-3.5 text-brand" />
                  Texto copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-brand" />
                  Copiar texto
                </>
              )}
            </button>
          </div>
        </section>

        {/* 3. Card de Imagem 1080x1350 */}
        <section className="rounded-2xl border border-border-subtle bg-canvas p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-tint text-brand flex items-center justify-center shrink-0">
              <ImageIcon className="w-4 h-4" strokeWidth={2} />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">
                Card de imagem (WhatsApp / Stories)
              </p>
              <p className="text-xs text-ink-muted">
                Imagem vertical 1080×1350 com foto, métricas e ingredientes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={generatingCard || !isOnline}
              onClick={() => handleCardImage("share")}
              className="min-h-10 px-3 rounded-xl bg-tint hover:bg-tint/80 text-brand text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Share2 className="w-3.5 h-3.5" />
              {generatingCard ? "Gerando..." : "Enviar card"}
            </button>
            <button
              type="button"
              disabled={generatingCard || !isOnline}
              onClick={() => handleCardImage("download")}
              className="min-h-10 px-3 rounded-xl border border-border-subtle bg-surface hover:bg-tint text-ink text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-brand" />
              Baixar PNG
            </button>
          </div>
        </section>

        {feedback && (
          <p className="text-xs rounded-xl px-3.5 py-2.5 bg-danger/10 text-danger">
            {feedback}
          </p>
        )}
      </div>
    </ModalDialog>
  );
}
