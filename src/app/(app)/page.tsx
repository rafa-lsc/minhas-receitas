import { createServerSupabaseClient } from "@/lib/supabase/server";
import { RecipeListView } from "@/components/recipe-list-view";
import type { Recipe } from "@/types/database";

export default async function HomePage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("recipes")
    .select("*, recipe_ingredients(name)")
    .order("updated_at", { ascending: false });

  return <RecipeListView recipes={(data as Recipe[]) ?? []} />;
}
