import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SharedRecipeView } from "@/components/shared-recipe-view";
import type { SharedRecipe } from "@/types/database";
import { formatYieldText } from "@/lib/share/format-whatsapp";

async function fetchSharedRecipe(token: string): Promise<SharedRecipe | null> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.rpc("get_shared_recipe", {
    p_share_token: token,
  });
  return (data as SharedRecipe | null) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const recipe = await fetchSharedRecipe(token);

  if (!recipe) {
    return { title: "Receita não encontrada" };
  }

  const metaParts: string[] = [];
  if (recipe.prep_time_min) metaParts.push(`${recipe.prep_time_min} min`);
  metaParts.push(formatYieldText(recipe.servings, recipe.yield_unit));

  const description = recipe.description?.trim()
    ? `${recipe.description.trim()} (${metaParts.join(" · ")})`
    : `Receita completa (${metaParts.join(" · ")}) — ajuste porções, converta medidas e use timers no celular.`;

  const ogImage = `/api/r/${token}/card`;

  return {
    title: recipe.title,
    description,
    openGraph: {
      title: `${recipe.title} · Minhas Receitas`,
      description,
      type: "article",
      images: [
        {
          url: ogImage,
          width: 1080,
          height: 1350,
          alt: recipe.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: recipe.title,
      description,
      images: [ogImage],
    },
  };
}

export default async function SharedRecipePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createServerSupabaseClient();

  const [recipe, { data: authData }] = await Promise.all([
    fetchSharedRecipe(token),
    supabase.auth.getUser(),
  ]);

  if (!recipe) {
    notFound();
  }

  const user = authData.user;
  const isOwner = Boolean(user && user.id === recipe.owner_id);

  return (
    <SharedRecipeView
      recipe={recipe}
      token={token}
      isAuthenticated={Boolean(user)}
      isOwner={isOwner}
    />
  );
}
