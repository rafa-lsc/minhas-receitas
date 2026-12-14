export type RecipeVisibility = "private" | "unlisted";
export type CookbookRole = "owner" | "editor" | "viewer";

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface RecipeIngredient {
  id?: string;
  recipe_id?: string;
  position: number;
  group_name: string;
  quantity: number | null;
  unit: string;
  name: string;
  note: string;
}

export interface RecipeStep {
  id?: string;
  recipe_id?: string;
  step_number: number;
  instruction: string;
  timer_seconds: number | null;
}

export interface Recipe {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  cover_image_path: string | null;
  servings: number;
  yield_unit: string;
  prep_time_min: number | null;
  difficulty: number | null;
  reference_urls: string[];
  tags: string[];
  visibility: RecipeVisibility;
  share_token: string | null;
  cloned_from_id: string | null;
  original_author_name: string | null;
  created_at: string;
  updated_at: string;
  recipe_ingredients?: RecipeIngredient[];
  recipe_steps?: RecipeStep[];
}

export interface RecipeFormInput {
  title: string;
  description: string;
  servings: number;
  yield_unit: string;
  prep_time_min: number | null;
  difficulty: number | null;
  reference_urls: string[];
  tags: string[];
  cover_image_path: string | null;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
}

export interface SharedRecipe extends Recipe {
  author_name?: string;
}

export interface Cookbook {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface CookbookMember {
  cookbook_id: string;
  user_id: string;
  role: CookbookRole;
  joined_at: string;
  profiles?: Pick<Profile, "id" | "display_name" | "avatar_url"> | null;
}

export interface CookbookInvite {
  id: string;
  cookbook_id: string;
  token: string;
  role: "editor" | "viewer";
  is_active: boolean;
  created_by: string;
  expires_at: string | null;
  created_at: string;
}

export interface CookbookInvitePreview {
  cookbook_id: string;
  title: string;
  description: string;
  role: "editor" | "viewer";
  owner_name: string;
  recipe_count: number;
  member_count: number;
}
