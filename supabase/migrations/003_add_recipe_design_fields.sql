-- Adiciona campos da nova identidade visual (Figma):
-- 1. difficulty: 1 a 5 estrelas (opcional)
-- 2. yield_unit: unidade do rendimento (ex: "porções", "unidades", "fatias")
-- 3. reference_urls: lista de links de referência exibidos na aba Informações

alter table public.recipes
  add column if not exists difficulty smallint check (difficulty between 1 and 5),
  add column if not exists yield_unit text not null default 'porções',
  add column if not exists reference_urls text[] not null default '{}';
