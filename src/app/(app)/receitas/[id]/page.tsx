import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { RecipeDetailView } from "@/components/recipe-detail-view";
import type { Recipe } from "@/types/database";

export default async function RecipeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const [{ data: authData }, { data: recipe }] = await Promise.all([
    supabase.auth.getUser(),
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
  const user = authData.user;
  const isOwner = Boolean(user && user.id === typedRecipe.owner_id);

  let canEdit = isOwner;
  if (!canEdit && user) {
    const { data: editAllowed } = await supabase.rpc("can_edit_recipe", {
      p_recipe_id: id,
      p_user_id: user.id,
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
