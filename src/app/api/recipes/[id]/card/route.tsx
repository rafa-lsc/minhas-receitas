import { createServerSupabaseClient } from "@/lib/supabase/server";
import { renderRecipeCardImage } from "@/lib/share/render-recipe-card";
import type { Recipe } from "@/types/database";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { data: recipe } = await supabase
    .from("recipes")
    .select("*, recipe_ingredients(*)")
    .eq("id", id)
    .single();

  if (!recipe) {
    return new Response("Receita não encontrada.", { status: 404 });
  }

  return renderRecipeCardImage(recipe as Recipe);
}
