-- =============================================================================
-- Minhas Receitas — Schema Inicial + Row Level Security (RLS) + Storage
-- Execute este arquivo inteiro no SQL Editor do seu projeto Supabase.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABELAS
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  cover_image_path text,
  servings integer not null default 4 check (servings > 0),
  prep_time_min integer check (prep_time_min is null or prep_time_min >= 0),
  tags text[] not null default '{}',
  visibility text not null default 'private' check (visibility in ('private', 'unlisted')),
  share_token text unique,
  cloned_from_id uuid references public.recipes (id) on delete set null,
  original_author_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  position integer not null default 0,
  group_name text not null default '',
  quantity numeric(10, 3),
  unit text not null default '',
  name text not null,
  note text not null default ''
);

create table if not exists public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  step_number integer not null,
  instruction text not null,
  timer_seconds integer check (timer_seconds is null or timer_seconds > 0)
);

create table if not exists public.cookbooks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cookbook_members (
  cookbook_id uuid not null references public.cookbooks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'editor', 'viewer')),
  joined_at timestamptz not null default now(),
  primary key (cookbook_id, user_id)
);

create table if not exists public.cookbook_invites (
  id uuid primary key default gen_random_uuid(),
  cookbook_id uuid not null references public.cookbooks (id) on delete cascade,
  token text not null unique,
  role text not null check (role in ('editor', 'viewer')),
  is_active boolean not null default true,
  created_by uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.cookbook_recipes (
  cookbook_id uuid not null references public.cookbooks (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  added_by uuid not null references public.profiles (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (cookbook_id, recipe_id)
);

-- -----------------------------------------------------------------------------
-- 2. ÍNDICES
-- -----------------------------------------------------------------------------

create index if not exists idx_recipes_owner on public.recipes (owner_id, updated_at desc);
create index if not exists idx_recipes_share_token on public.recipes (share_token) where share_token is not null;
create index if not exists idx_recipes_tags on public.recipes using gin (tags);
create index if not exists idx_ingredients_recipe on public.recipe_ingredients (recipe_id, position);
create index if not exists idx_steps_recipe on public.recipe_steps (recipe_id, step_number);
create index if not exists idx_cookbook_members_user on public.cookbook_members (user_id);
create index if not exists idx_cookbook_recipes_recipe on public.cookbook_recipes (recipe_id);

-- -----------------------------------------------------------------------------
-- 3. TRIGGERS (perfil automático + updated_at + dono automático no cookbook)
-- -----------------------------------------------------------------------------

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_recipes_updated_at on public.recipes;
create trigger trg_recipes_updated_at
  before update on public.recipes
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_cookbooks_updated_at on public.cookbooks;
create trigger trg_cookbooks_updated_at
  before update on public.cookbooks
  for each row execute function public.handle_updated_at();

-- Cria perfil automaticamente ao cadastrar usuário no Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1),
      'Cozinheiro'
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Adiciona automaticamente o criador de um cookbook como 'owner' em cookbook_members
create or replace function public.handle_new_cookbook()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.cookbook_members (cookbook_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_cookbook_created on public.cookbooks;
create trigger on_cookbook_created
  after insert on public.cookbooks
  for each row execute function public.handle_new_cookbook();

-- -----------------------------------------------------------------------------
-- 4. FUNÇÕES AUXILIARES DE PERMISSÃO (evitam recursão em RLS)
-- -----------------------------------------------------------------------------

create or replace function public.is_cookbook_member(p_cookbook_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.cookbook_members
    where cookbook_id = p_cookbook_id and user_id = p_user_id
  );
$$;

create or replace function public.can_edit_cookbook(p_cookbook_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.cookbook_members
    where cookbook_id = p_cookbook_id
      and user_id = p_user_id
      and role in ('owner', 'editor')
  );
$$;

create or replace function public.can_view_recipe(p_recipe_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.recipes r
    where r.id = p_recipe_id
      and (
        r.owner_id = p_user_id
        or r.visibility = 'unlisted'
        or exists (
          select 1
          from public.cookbook_recipes cr
          join public.cookbook_members cm on cm.cookbook_id = cr.cookbook_id
          where cr.recipe_id = r.id and cm.user_id = p_user_id
        )
      )
  );
$$;

create or replace function public.can_edit_recipe(p_recipe_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.recipes r
    where r.id = p_recipe_id
      and (
        r.owner_id = p_user_id
        or exists (
          select 1
          from public.cookbook_recipes cr
          join public.cookbook_members cm on cm.cookbook_id = cr.cookbook_id
          where cr.recipe_id = r.id
            and cm.user_id = p_user_id
            and cm.role in ('owner', 'editor')
        )
      )
  );
$$;

-- -----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_steps enable row level security;
alter table public.cookbooks enable row level security;
alter table public.cookbook_members enable row level security;
alter table public.cookbook_invites enable row level security;
alter table public.cookbook_recipes enable row level security;

-- PROFILES
create policy "Perfis visíveis para usuários autenticados"
  on public.profiles for select
  using (auth.uid() is not null);

create policy "Usuário cria o próprio perfil"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Usuário atualiza o próprio perfil"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- RECIPES
create policy "Leitura de receitas próprias, de livros ou não-listadas"
  on public.recipes for select
  using (
    owner_id = auth.uid()
    or visibility = 'unlisted'
    or (auth.uid() is not null and public.can_view_recipe(id, auth.uid()))
  );

create policy "Usuário cria suas próprias receitas"
  on public.recipes for insert
  with check (auth.uid() = owner_id);

create policy "Dono ou editor de livro pode atualizar receita"
  on public.recipes for update
  using (
    owner_id = auth.uid()
    or (auth.uid() is not null and public.can_edit_recipe(id, auth.uid()))
  )
  with check (
    owner_id = auth.uid()
    or (auth.uid() is not null and public.can_edit_recipe(id, auth.uid()))
  );

create policy "Apenas o dono pode excluir a receita"
  on public.recipes for delete
  using (auth.uid() = owner_id);

-- RECIPE_INGREDIENTS
create policy "Leitura de ingredientes segue permissão da receita"
  on public.recipe_ingredients for select
  using (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_id
        and (
          r.visibility = 'unlisted'
          or (auth.uid() is not null and public.can_view_recipe(r.id, auth.uid()))
        )
    )
  );

create policy "Escrita de ingredientes exige permissão de edição na receita"
  on public.recipe_ingredients for all
  using (auth.uid() is not null and public.can_edit_recipe(recipe_id, auth.uid()))
  with check (auth.uid() is not null and public.can_edit_recipe(recipe_id, auth.uid()));

-- RECIPE_STEPS
create policy "Leitura de passos segue permissão da receita"
  on public.recipe_steps for select
  using (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_id
        and (
          r.visibility = 'unlisted'
          or (auth.uid() is not null and public.can_view_recipe(r.id, auth.uid()))
        )
    )
  );

create policy "Escrita de passos exige permissão de edição na receita"
  on public.recipe_steps for all
  using (auth.uid() is not null and public.can_edit_recipe(recipe_id, auth.uid()))
  with check (auth.uid() is not null and public.can_edit_recipe(recipe_id, auth.uid()));

-- COOKBOOKS
create policy "Membros podem ver seus livros"
  on public.cookbooks for select
  using (
    owner_id = auth.uid()
    or (auth.uid() is not null and public.is_cookbook_member(id, auth.uid()))
  );

create policy "Usuário autenticado pode criar livro"
  on public.cookbooks for insert
  with check (auth.uid() = owner_id);

create policy "Dono atualiza livro"
  on public.cookbooks for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Dono exclui livro"
  on public.cookbooks for delete
  using (auth.uid() = owner_id);

-- COOKBOOK_MEMBERS
create policy "Membros veem quem participa do mesmo livro"
  on public.cookbook_members for select
  using (auth.uid() is not null and public.is_cookbook_member(cookbook_id, auth.uid()));

create policy "Dono do livro gerencia membros"
  on public.cookbook_members for all
  using (
    exists (
      select 1 from public.cookbooks c
      where c.id = cookbook_id and c.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.cookbooks c
      where c.id = cookbook_id and c.owner_id = auth.uid()
    )
  );

-- COOKBOOK_INVITES
create policy "Dono gerencia convites do livro"
  on public.cookbook_invites for all
  using (
    exists (
      select 1 from public.cookbooks c
      where c.id = cookbook_id and c.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.cookbooks c
      where c.id = cookbook_id and c.owner_id = auth.uid()
    )
  );

-- COOKBOOK_RECIPES
create policy "Membros veem receitas vinculadas ao livro"
  on public.cookbook_recipes for select
  using (auth.uid() is not null and public.is_cookbook_member(cookbook_id, auth.uid()));

create policy "Editores e donos adicionam/removem receitas do livro"
  on public.cookbook_recipes for all
  using (auth.uid() is not null and public.can_edit_cookbook(cookbook_id, auth.uid()))
  with check (auth.uid() is not null and public.can_edit_cookbook(cookbook_id, auth.uid()));

-- -----------------------------------------------------------------------------
-- 6. RPCs (Clonar receita compartilhada & Aceitar convite de livro)
-- -----------------------------------------------------------------------------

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
    owner_id, title, description, cover_image_path, servings, prep_time_min,
    tags, visibility, cloned_from_id, original_author_name
  )
  values (
    v_uid, v_src.title, v_src.description, v_src.cover_image_path, v_src.servings,
    v_src.prep_time_min, v_src.tags, 'private', v_src.id,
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

create or replace function public.accept_cookbook_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_invite public.cookbook_invites%rowtype;
begin
  if v_uid is null then
    raise exception 'Autenticação obrigatória para aceitar convite.';
  end if;

  select * into v_invite
  from public.cookbook_invites
  where token = p_token
    and is_active = true
    and (expires_at is null or expires_at > now());

  if not found then
    raise exception 'Convite inválido ou expirado.';
  end if;

  insert into public.cookbook_members (cookbook_id, user_id, role)
  values (v_invite.cookbook_id, v_uid, v_invite.role)
  on conflict (cookbook_id, user_id) do update
    set role = case
      when cookbook_members.role = 'owner' then 'owner'
      else excluded.role
    end;

  return v_invite.cookbook_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 7. STORAGE BUCKET PARA CAPAS (WebP)
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('recipe-covers', 'recipe-covers', true)
on conflict (id) do nothing;

create policy "Leitura pública das capas de receitas"
  on storage.objects for select
  using (bucket_id = 'recipe-covers');

create policy "Usuário faz upload de capa na própria pasta"
  on storage.objects for insert
  with check (
    bucket_id = 'recipe-covers'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Usuário atualiza/remove apenas suas próprias capas"
  on storage.objects for delete
  using (
    bucket_id = 'recipe-covers'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );
