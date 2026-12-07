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
  const isOwner = authData.user?.id === typedRecipe.owner_id;

  return (
    <RecipeDetailView
      recipe={typedRecipe}
      canEdit={isOwner}
      isOwner={isOwner}
    />
  );
}
