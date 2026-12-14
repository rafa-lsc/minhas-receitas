import { notFound } from "next/navigation";
import {
  createServerSupabaseClient,
  getServerUserId,
} from "@/lib/supabase/server";
import { RecipeDetailView } from "@/components/recipe-detail-view";
import type { Recipe } from "@/types/database";

export default async function RecipeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const [userId, { data: recipe }] = await Promise.all([
    getServerUserId(supabase),
    supabase
      .from("recipes")
      .select("*, recipe_ingredients(*), recipe_steps(*)")
      .eq("id", id)
      .single(),
  ]);

  if (!recipe) {
    notFound();
  }

  const typedRecipe = recipe as Recipe;
  const isOwner = Boolean(userId && userId === typedRecipe.owner_id);

  let canEdit = isOwner;
  if (!canEdit && userId) {
    const { data: editAllowed } = await supabase.rpc("can_edit_recipe", {
      p_recipe_id: id,
      p_user_id: userId,
    });
    canEdit = Boolean(editAllowed);
  }

  return (
    <RecipeDetailView
      recipe={typedRecipe}
      canEdit={canEdit}
      isOwner={isOwner}
    />
  );
}
