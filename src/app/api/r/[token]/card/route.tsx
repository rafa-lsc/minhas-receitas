import { createServerSupabaseClient } from "@/lib/supabase/server";
import { renderRecipeCardImage } from "@/lib/share/render-recipe-card";
import type { SharedRecipe } from "@/types/database";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase.rpc("get_shared_recipe", {
    p_share_token: token,
  });

  if (!data) {
    return new Response("Receita compartilhada não encontrada.", {
      status: 404,
    });
  }

  const shared = data as SharedRecipe;
  return renderRecipeCardImage(shared, shared.author_name);
}
