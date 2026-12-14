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
