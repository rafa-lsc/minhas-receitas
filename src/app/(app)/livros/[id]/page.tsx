import { notFound } from "next/navigation";
import {
  createServerSupabaseClient,
  getServerUserId,
} from "@/lib/supabase/server";
import { CookbookDetailView } from "@/components/cookbook-detail-view";
import type {
  Cookbook,
  CookbookInvite,
  CookbookMember,
  CookbookRole,
  Recipe,
} from "@/types/database";

export default async function CookbookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const userId = await getServerUserId(supabase);

  if (!userId) {
    notFound();
  }

  const [
    { data: cookbook },
    { data: memberRows },
    { data: linkedRows },
    { data: myRecipes },
  ] = await Promise.all([
    supabase.from("cookbooks").select("*").eq("id", id).single(),
    supabase
      .from("cookbook_members")
      .select("cookbook_id, user_id, role, joined_at, profiles(id, display_name, avatar_url)")
      .eq("cookbook_id", id)
      .order("joined_at", { ascending: true }),
    supabase
      .from("cookbook_recipes")
      .select("added_at, recipes(*)")
      .eq("cookbook_id", id)
      .order("added_at", { ascending: false }),
    supabase
      .from("recipes")
      .select("id, title, cover_image_path, prep_time_min, servings, yield_unit")
      .eq("owner_id", userId)
      .order("updated_at", { ascending: false }),
  ]);

  if (!cookbook) {
    notFound();
  }

  const typedBook = cookbook as Cookbook;
  const members = (memberRows ?? []) as unknown as CookbookMember[];
  const myMembership = members.find((m) => m.user_id === userId);
  const myRole: CookbookRole =
    typedBook.owner_id === userId
      ? "owner"
      : myMembership?.role ?? "viewer";

  let invites: CookbookInvite[] = [];
  if (myRole === "owner") {
    const { data: invRows } = await supabase
      .from("cookbook_invites")
      .select("*")
      .eq("cookbook_id", id)
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    invites = (invRows ?? []) as CookbookInvite[];
  }

  const linkedRecipes: Recipe[] = (linkedRows ?? [])
    .map((row) => (row as unknown as { recipes: Recipe | null }).recipes)
    .filter((r): r is Recipe => Boolean(r));

  return (
    <CookbookDetailView
      cookbook={typedBook}
      myRole={myRole}
      currentUserId={userId}
      initialRecipes={linkedRecipes}
      myOwnRecipes={
        (myRecipes ?? []) as Array<
          Pick<
            Recipe,
            "id" | "title" | "cover_image_path" | "prep_time_min" | "servings" | "yield_unit"
          >
        >
      }
      initialMembers={members}
      initialInvites={invites}
    />
  );
}
