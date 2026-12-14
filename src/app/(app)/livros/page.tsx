import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  CookbooksListView,
  type CookbookSummary,
} from "@/components/cookbooks-list-view";
import type { CookbookRole } from "@/types/database";

export default async function CookbooksPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <CookbooksListView cookbooks={[]} />;
  }

  const { data: rows } = await supabase
    .from("cookbooks")
    .select(
      "id, title, description, owner_id, cookbook_members(user_id, role), cookbook_recipes(recipe_id)"
    )
    .order("updated_at", { ascending: false });

  const cookbooks: CookbookSummary[] = (rows ?? []).map((row) => {
    const members =
      (row.cookbook_members as Array<{ user_id: string; role: CookbookRole }>) ??
      [];
    const recipes =
      (row.cookbook_recipes as Array<{ recipe_id: string }>) ?? [];
    const myMembership = members.find((m) => m.user_id === user.id);
    const myRole: CookbookRole =
      row.owner_id === user.id
        ? "owner"
        : myMembership?.role ?? "viewer";

    return {
      id: row.id as string,
      title: row.title as string,
      description: (row.description as string) ?? "",
      myRole,
      recipeCount: recipes.length,
      memberCount: members.length,
    };
  });

  return <CookbooksListView cookbooks={cookbooks} />;
}
