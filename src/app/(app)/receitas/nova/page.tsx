import { RecipeEditor } from "@/components/recipe-editor";

export default async function NewRecipePage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string }>;
}) {
  const params = await searchParams;
  const initialMode = params.modo === "colar" ? "paste" : "manual";

  return <RecipeEditor mode="create" initialMode={initialMode} />;
}
