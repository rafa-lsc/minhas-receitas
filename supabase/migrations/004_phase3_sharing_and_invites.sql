-- =============================================================================
-- Fase 3 — Compartilhamento Seguro, Clonagem Completa & Preview de Convites
-- Execute este arquivo no SQL Editor do seu projeto Supabase.
-- =============================================================================

-- 1. Atualiza clone_shared_recipe para copiar também yield_unit, difficulty e reference_urls
create or replace function public.clone_shared_recipe(p_share_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_src public.recipes%rowtype;
  v_author_name text;
  v_new_id uuid;
begin
  if v_uid is null then
    raise exception 'Autenticação obrigatória para clonar receita.';
  end if;

  select * into v_src
  from public.recipes
  where share_token = p_share_token and visibility = 'unlisted';

  if not found then
    raise exception 'Receita compartilhada não encontrada.';
  end if;

  select display_name into v_author_name
  from public.profiles where id = v_src.owner_id;

  insert into public.recipes (
    owner_id, title, description, cover_image_path, servings, yield_unit,
    prep_time_min, difficulty, reference_urls, tags, visibility,
    cloned_from_id, original_author_name
  )
  values (
    v_uid, v_src.title, v_src.description, v_src.cover_image_path, v_src.servings,
    coalesce(v_src.yield_unit, 'porções'), v_src.prep_time_min, v_src.difficulty,
    coalesce(v_src.reference_urls, '{}'), v_src.tags, 'private', v_src.id,
    coalesce(v_src.original_author_name, v_author_name)
  )
  returning id into v_new_id;

  insert into public.recipe_ingredients (recipe_id, position, group_name, quantity, unit, name, note)
  select v_new_id, position, group_name, quantity, unit, name, note
  from public.recipe_ingredients
  where recipe_id = v_src.id;

  insert into public.recipe_steps (recipe_id, step_number, instruction, timer_seconds)
  select v_new_id, step_number, instruction, timer_seconds
  from public.recipe_steps
  where recipe_id = v_src.id;

  return v_new_id;
end;
$$;

-- 2. RPC seguro para ler receita compartilhada APENAS pelo share_token exato
create or replace function public.get_shared_recipe(p_share_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_recipe public.recipes%rowtype;
  v_author_name text;
  v_ingredients jsonb;
  v_steps jsonb;
begin
  if p_share_token is null or length(trim(p_share_token)) = 0 then
    return null;
  end if;

  select * into v_recipe
  from public.recipes
  where share_token = p_share_token
    and visibility = 'unlisted'
  limit 1;

  if not found then
    return null;
  end if;

  select display_name into v_author_name
  from public.profiles
  where id = v_recipe.owner_id;

  select coalesce(
    jsonb_agg(to_jsonb(i) order by i.position asc),
    '[]'::jsonb
  ) into v_ingredients
  from public.recipe_ingredients i
  where i.recipe_id = v_recipe.id;

  select coalesce(
    jsonb_agg(to_jsonb(s) order by s.step_number asc),
    '[]'::jsonb
  ) into v_steps
  from public.recipe_steps s
  where s.recipe_id = v_recipe.id;

  return to_jsonb(v_recipe) || jsonb_build_object(
    'author_name', coalesce(v_recipe.original_author_name, v_author_name, 'Cozinheiro'),
    'recipe_ingredients', v_ingredients,
    'recipe_steps', v_steps
  );
end;
$$;

-- 3. RPC seguro para pré-visualizar convite de livro colaborativo sem expor tabela
create or replace function public.get_cookbook_invite_preview(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_invite public.cookbook_invites%rowtype;
  v_cookbook public.cookbooks%rowtype;
  v_owner_name text;
  v_recipe_count integer;
  v_member_count integer;
begin
  if p_token is null or length(trim(p_token)) = 0 then
    return null;
  end if;

  select * into v_invite
  from public.cookbook_invites
  where token = p_token
    and is_active = true
    and (expires_at is null or expires_at > now())
  limit 1;

  if not found then
    return null;
  end if;

  select * into v_cookbook
  from public.cookbooks
  where id = v_invite.cookbook_id;

  if not found then
    return null;
  end if;

  select display_name into v_owner_name
  from public.profiles
  where id = v_cookbook.owner_id;

  select count(*)::integer into v_recipe_count
  from public.cookbook_recipes
  where cookbook_id = v_cookbook.id;

  select count(*)::integer into v_member_count
  from public.cookbook_members
  where cookbook_id = v_cookbook.id;

  return jsonb_build_object(
    'cookbook_id', v_cookbook.id,
    'title', v_cookbook.title,
    'description', v_cookbook.description,
    'role', v_invite.role,
    'owner_name', coalesce(v_owner_name, 'Cozinheiro'),
    'recipe_count', v_recipe_count,
    'member_count', v_member_count
  );
end;
$$;

-- 4. Endurece RLS: receitas unlisted só são lidas via get_shared_recipe(token), nunca por listagem global
drop policy if exists "Leitura de receitas próprias, de livros ou não-listadas" on public.recipes;
create policy "Leitura de receitas próprias ou de livros"
  on public.recipes for select
  using (
    owner_id = auth.uid()
    or (
      auth.uid() is not null
      and exists (
        select 1
        from public.cookbook_recipes cr
        join public.cookbook_members cm on cm.cookbook_id = cr.cookbook_id
        where cr.recipe_id = recipes.id and cm.user_id = auth.uid()
      )
    )
  );

drop policy if exists "Leitura de ingredientes segue permissão da receita" on public.recipe_ingredients;
create policy "Leitura de ingredientes segue permissão da receita"
  on public.recipe_ingredients for select
  using (
    auth.uid() is not null
    and exists (
      select 1 from public.recipes r
      where r.id = recipe_id
        and (
          r.owner_id = auth.uid()
          or exists (
            select 1
            from public.cookbook_recipes cr
            join public.cookbook_members cm on cm.cookbook_id = cr.cookbook_id
            where cr.recipe_id = r.id and cm.user_id = auth.uid()
          )
        )
    )
  );

drop policy if exists "Leitura de passos segue permissão da receita" on public.recipe_steps;
create policy "Leitura de passos segue permissão da receita"
  on public.recipe_steps for select
  using (
    auth.uid() is not null
    and exists (
      select 1 from public.recipes r
      where r.id = recipe_id
        and (
          r.owner_id = auth.uid()
          or exists (
            select 1
            from public.cookbook_recipes cr
            join public.cookbook_members cm on cm.cookbook_id = cr.cookbook_id
            where cr.recipe_id = r.id and cm.user_id = auth.uid()
          )
        )
    )
  );

-- 5. Permite que um membro (não dono) saia de um livro colaborativo
drop policy if exists "Membro pode sair do livro" on public.cookbook_members;
create policy "Membro pode sair do livro"
  on public.cookbook_members for delete
  using (auth.uid() = user_id and role <> 'owner');

-- 6. Permissões de execução das funções RPC
grant execute on function public.get_shared_recipe(text) to anon, authenticated;
grant execute on function public.get_cookbook_invite_preview(text) to anon, authenticated;
grant execute on function public.clone_shared_recipe(text) to authenticated;
grant execute on function public.accept_cookbook_invite(text) to authenticated;
