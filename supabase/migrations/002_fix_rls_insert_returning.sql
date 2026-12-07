-- =============================================================================
-- Fix: Permitir INSERT ... RETURNING em recipes e cookbooks via RLS
-- + Garantir perfil em public.profiles para usuários já existentes
-- Execute este script no SQL Editor do Supabase.
-- =============================================================================

-- 1. Garante que qualquer usuário já cadastrado no Auth tenha linha em public.profiles
insert into public.profiles (id, display_name, avatar_url)
select
  u.id,
  coalesce(
    u.raw_user_meta_data ->> 'full_name',
    u.raw_user_meta_data ->> 'name',
    split_part(u.email, '@', 1),
    'Cozinheiro'
  ),
  u.raw_user_meta_data ->> 'avatar_url'
from auth.users u
on conflict (id) do nothing;

-- 2. Permite que o próprio usuário crie seu perfil caso ainda não exista
drop policy if exists "Usuário cria o próprio perfil" on public.profiles;
create policy "Usuário cria o próprio perfil"
  on public.profiles for insert
  with check (auth.uid() = id);

-- 3. Corrige política SELECT de recipes (checa owner_id diretamente sem depender de função STABLE)
drop policy if exists "Leitura de receitas próprias, de livros ou não-listadas" on public.recipes;
create policy "Leitura de receitas próprias, de livros ou não-listadas"
  on public.recipes for select
  using (
    owner_id = auth.uid()
    or visibility = 'unlisted'
    or (auth.uid() is not null and public.can_view_recipe(id, auth.uid()))
  );

-- 4. Corrige política UPDATE de recipes (checa owner_id diretamente)
drop policy if exists "Dono ou editor de livro pode atualizar receita" on public.recipes;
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

-- 5. Corrige política SELECT de cookbooks (evita o mesmo problema em INSERT ... RETURNING)
drop policy if exists "Membros podem ver seus livros" on public.cookbooks;
create policy "Membros podem ver seus livros"
  on public.cookbooks for select
  using (
    owner_id = auth.uid()
    or (auth.uid() is not null and public.is_cookbook_member(id, auth.uid()))
  );
