import type { Recipe } from "@/types/database";

const DB_NAME = "minhas-receitas-offline";
const DB_VERSION = 1;
const RECIPES_STORE = "recipes";

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(RECIPES_STORE)) {
          db.createObjectStore(RECIPES_STORE, { keyPath: "id" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveRecipeDetailToCache(recipe: Recipe): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(RECIPES_STORE, "readwrite");
      tx.objectStore(RECIPES_STORE).put({
        ...recipe,
        _cachedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Merges a list of recipes into IndexedDB while preserving previously cached
 * full steps/ingredients for recipes that have already been opened.
 */
export async function saveRecipesToCache(recipes: Recipe[]): Promise<void> {
  const db = await openOfflineDb();
  if (!db || recipes.length === 0) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(RECIPES_STORE, "readwrite");
      const store = tx.objectStore(RECIPES_STORE);

      for (const recipe of recipes) {
        const getReq = store.get(recipe.id);
        getReq.onsuccess = () => {
          const existing = getReq.result as Recipe | undefined;
          const merged: Recipe & { _cachedAt: number } = {
            ...existing,
            ...recipe,
            recipe_ingredients:
              recipe.recipe_ingredients &&
              recipe.recipe_ingredients.some((i) => "position" in i)
                ? recipe.recipe_ingredients
                : existing?.recipe_ingredients ?? recipe.recipe_ingredients,
            recipe_steps:
              recipe.recipe_steps && recipe.recipe_steps.length > 0
                ? recipe.recipe_steps
                : existing?.recipe_steps,
            _cachedAt: Date.now(),
          };
          store.put(merged);
        };
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getCachedRecipes(): Promise<Recipe[]> {
  const db = await openOfflineDb();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(RECIPES_STORE, "readonly");
      const req = tx.objectStore(RECIPES_STORE).getAll();
      req.onsuccess = () => {
        const rows = (req.result as Recipe[]) ?? [];
        rows.sort((a, b) =>
          (b.updated_at ?? "").localeCompare(a.updated_at ?? "")
        );
        resolve(rows);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function getCachedRecipeById(id: string): Promise<Recipe | null> {
  const db = await openOfflineDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(RECIPES_STORE, "readonly");
      const req = tx.objectStore(RECIPES_STORE).get(id);
      req.onsuccess = () => resolve((req.result as Recipe) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
