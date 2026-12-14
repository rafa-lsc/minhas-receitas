import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { RecipeEditor } from "@/components/recipe-editor";
import type { Recipe, RecipeFormInput } from "@/types/database";

export default async function EditRecipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from("recipes")
    .select("*, recipe_ingredients(*), recipe_steps(*)")
    .eq("id", id)
    .single();

  if (!data) {
    notFound();
  }

  const recipe = data as Recipe;
  const initialData: RecipeFormInput = {
    title: recipe.title,
    description: recipe.description,
    servings: recipe.servings,
    yield_unit: recipe.yield_unit || "porções",
    prep_time_min: recipe.prep_time_min,
    difficulty: recipe.difficulty ?? null,
    reference_urls: recipe.reference_urls ?? [],
    tags: recipe.tags ?? [],
    cover_image_path: recipe.cover_image_path,
    ingredients: [...(recipe.recipe_ingredients ?? [])].sort(
      (a, b) => a.position - b.position
    ),
    steps: [...(recipe.recipe_steps ?? [])].sort(
      (a, b) => a.step_number - b.step_number
    ),
  };

  return (
    <RecipeEditor
      mode="edit"
      recipeId={recipe.id}
      initialData={initialData}
    />
  );
}
