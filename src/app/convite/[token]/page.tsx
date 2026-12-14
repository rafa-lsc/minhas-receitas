import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { InviteAcceptView } from "@/components/invite-accept-view";
import type { CookbookInvitePreview } from "@/types/database";

async function fetchInvitePreview(
  token: string
): Promise<CookbookInvitePreview | null> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.rpc("get_cookbook_invite_preview", {
    p_token: token,
  });
  return (data as CookbookInvitePreview | null) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const preview = await fetchInvitePreview(token);
  if (!preview) {
    return { title: "Convite inválido" };
  }
  return {
    title: `Convite · ${preview.title}`,
    description: `${preview.owner_name} convidou você para o livro colaborativo "${preview.title}" no Minhas Receitas.`,
  };
}

export default async function CookbookInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createServerSupabaseClient();

  const [preview, { data: authData }] = await Promise.all([
    fetchInvitePreview(token),
    supabase.auth.getUser(),
  ]);

  return (
    <InviteAcceptView
      token={token}
      preview={preview}
      isAuthenticated={Boolean(authData.user)}
    />
  );
}
