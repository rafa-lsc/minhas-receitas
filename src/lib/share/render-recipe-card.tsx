import { ImageResponse } from "next/og";
import type { Recipe } from "@/types/database";
import { getCoverPublicUrl } from "@/lib/supabase/client";
import {
  formatIngredientLineForShare,
  formatYieldText,
} from "@/lib/share/format-whatsapp";

export function renderRecipeCardImage(recipe: Recipe, authorName?: string) {
  const coverUrl = getCoverPublicUrl(recipe.cover_image_path);
  const category = recipe.tags?.[0] ?? null;
  const ingredients = [...(recipe.recipe_ingredients ?? [])]
    .sort((a, b) => a.position - b.position)
    .slice(0, 7);
  const remainingCount = Math.max(
    0,
    (recipe.recipe_ingredients?.length ?? 0) - ingredients.length
  );
  const difficulty =
    typeof recipe.difficulty === "number" &&
    recipe.difficulty >= 1 &&
    recipe.difficulty <= 5
      ? recipe.difficulty
      : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1080px",
          height: "1350px",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#FFFFFF",
          fontFamily: "sans-serif",
          color: "#093D59",
        }}
      >
        {/* Hero azul com gradiente do Figma */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "44px 56px 48px",
            backgroundImage:
              "linear-gradient(151.64deg, #7EBFF6 3%, #1545D4 100%)",
            height: "520px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "28px",
            }}
          >
            <div
              style={{
                display: "flex",
                backgroundColor: "#FFFFFF",
                color: "#093D59",
                borderRadius: "999px",
                padding: "10px 24px",
                fontSize: "24px",
                fontWeight: 700,
              }}
            >
              Minhas Receitas
            </div>
            {category && (
              <div
                style={{
                  display: "flex",
                  backgroundColor: "#FFFFFF",
                  color: "#093D59",
                  borderRadius: "999px",
                  padding: "10px 24px",
                  fontSize: "24px",
                  fontWeight: 700,
                }}
              >
                {category}
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flex: 1,
              borderRadius: "28px",
              border: "3px solid #1A5A7B",
              overflow: "hidden",
              backgroundColor: "#E8F2FB",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={recipe.title}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <div
                style={{
                  display: "flex",
                  fontSize: "120px",
                  fontWeight: 800,
                  color: "#1545D4",
                }}
              >
                {recipe.title.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
        </div>

        {/* Corpo branco */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            padding: "44px 56px 36px",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div
                style={{
                  fontSize: "58px",
                  fontWeight: 800,
                  lineHeight: 1.1,
                  letterSpacing: "-1.5px",
                  color: "#093D59",
                }}
              >
                {recipe.title}
              </div>
              {recipe.description?.trim() && (
                <div
                  style={{
                    fontSize: "25px",
                    fontStyle: "italic",
                    lineHeight: 1.35,
                    color: "#3B6780",
                  }}
                >
                  {recipe.description.trim().slice(0, 140)}
                </div>
              )}
            </div>

            {/* Card de métricas */}
            <div
              style={{
                display: "flex",
                backgroundColor: "rgba(190, 219, 244, 0.35)",
                borderRadius: "22px",
                padding: "22px 24px",
                justifyContent: "space-around",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    fontSize: "32px",
                    fontWeight: 800,
                    color: "#1545D4",
                  }}
                >
                  {difficulty ? `${"★".repeat(difficulty)}${"☆".repeat(5 - difficulty)}` : "—"}
                </div>
                <div style={{ fontSize: "20px", color: "#093D59", marginTop: "4px" }}>
                  Dificuldade
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    fontSize: "34px",
                    fontWeight: 800,
                    color: "#1545D4",
                  }}
                >
                  {recipe.prep_time_min ? `${recipe.prep_time_min} min` : "—"}
                </div>
                <div style={{ fontSize: "20px", color: "#093D59", marginTop: "4px" }}>
                  Tempo total
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    fontSize: "34px",
                    fontWeight: 800,
                    color: "#1545D4",
                  }}
                >
                  {formatYieldText(recipe.servings, recipe.yield_unit)}
                </div>
                <div style={{ fontSize: "20px", color: "#093D59", marginTop: "4px" }}>
                  Rendimento
                </div>
              </div>
            </div>

            {/* Resumo dos ingredientes */}
            {ingredients.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div
                  style={{
                    fontSize: "32px",
                    fontWeight: 800,
                    color: "#093D59",
                  }}
                >
                  Ingredientes
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {ingredients.map((ing, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        fontSize: "24px",
                        color: "#093D59",
                      }}
                    >
                      <div
                        style={{
                          width: "14px",
                          height: "14px",
                          borderRadius: "4px",
                          border: "2.5px solid #1545D4",
                        }}
                      />
                      <span>
                        {formatIngredientLineForShare(
                          ing,
                          recipe.servings,
                          recipe.servings
                        )}
                      </span>
                    </div>
                  ))}
                  {remainingCount > 0 && (
                    <div
                      style={{
                        fontSize: "22px",
                        fontWeight: 700,
                        color: "#1545D4",
                        marginTop: "4px",
                      }}
                    >
                      + {remainingCount} ingrediente{remainingCount > 1 ? "s" : ""} e modo de preparo completo
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Rodapé azul navegação */}
        <div
          style={{
            display: "flex",
            backgroundColor: "#2F5AD9",
            color: "#FFFFFF",
            padding: "26px 56px",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "22px",
            fontWeight: 600,
          }}
        >
          <span>
            {authorName ? `Compartilhada por ${authorName}` : "Livro de Receitas"}
          </span>
          <span>minhas-receitas</span>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
    }
  );
}
