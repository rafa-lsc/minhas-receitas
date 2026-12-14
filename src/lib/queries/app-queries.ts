import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import {
  getCachedRecipes,
  saveRecipesToCache,
} from "@/lib/offline/recipe-cache";
import type { CookbookRole, Recipe } from "@/types/database";

export interface CookbookSummary {
  id: string;
  title: string;
  description: string;
  myRole: CookbookRole;
  recipeCount: number;
  memberCount: number;
}

export interface UserProfileData {
  id: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
}

export const queryKeys = {
  recipes: () => ["recipes"] as const,
  cookbooks: () => ["cookbooks"] as const,
  profile: () => ["profile"] as const,
};

async function getCurrentSessionUser() {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session?.user) {
    return { supabase, user: session.user };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabase, user };
}

export async function fetchMyRecipes(): Promise<Recipe[]> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return getCachedRecipes();
  }

  try {
    const { supabase, user } = await getCurrentSessionUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("recipes")
      .select("*, recipe_ingredients(name)")
      .eq("owner_id", user.id)
      .order("updated_at", { ascending: false });

    if (error) throw error;

    const recipes = (data as Recipe[]) ?? [];
    if (recipes.length > 0) {
      void saveRecipesToCache(recipes);
    }
    return recipes;
  } catch {
    const cached = await getCachedRecipes();
    if (cached.length > 0) return cached;
    return [];
  }
}

export async function fetchMyCookbooks(): Promise<CookbookSummary[]> {
  const { supabase, user } = await getCurrentSessionUser();
  if (!user) return [];

  const { data: rows, error } = await supabase
    .from("cookbooks")
    .select(
      "id, title, description, owner_id, cookbook_members(user_id, role), cookbook_recipes(recipe_id)"
    )
    .order("updated_at", { ascending: false });

  if (error) throw error;

  return (rows ?? []).map((row) => {
    const members =
      (row.cookbook_members as Array<{ user_id: string; role: CookbookRole }>) ??
      [];
    const recipes =
      (row.cookbook_recipes as Array<{ recipe_id: string }>) ?? [];
    const myMembership = members.find((m) => m.user_id === user.id);
    const myRole: CookbookRole =
      row.owner_id === user.id ? "owner" : myMembership?.role ?? "viewer";

    return {
      id: row.id as string,
      title: row.title as string,
      description: (row.description as string) ?? "",
      myRole,
      recipeCount: recipes.length,
      memberCount: members.length,
    };
  });
}

export async function fetchMyProfile(): Promise<UserProfileData | null> {
  const { supabase, user } = await getCurrentSessionUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", user.id)
    .single();

  const displayName =
    profile?.display_name || user.email?.split("@")[0] || "Cozinheiro";

  return {
    id: user.id,
    email: user.email ?? null,
    displayName,
    avatarUrl: profile?.avatar_url ?? null,
  };
}

export const recipesQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.recipes(),
    queryFn: fetchMyRecipes,
  });

export const cookbooksQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.cookbooks(),
    queryFn: fetchMyCookbooks,
  });

export const profileQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.profile(),
    queryFn: fetchMyProfile,
  });
