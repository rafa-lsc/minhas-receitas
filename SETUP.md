# Guia de Setup Manual — Minhas Receitas

Siga este passo a passo para conectar seu banco de dados Supabase, ativar login (Google + E-mail/Senha/Magic Link) e rodar o aplicativo localmente ou no celular.

---

## Passo 1 — Criar o projeto gratuito no Supabase

1. Acesse [supabase.com](https://supabase.com) e faça login (pode usar sua conta GitHub).
2. Clique em **New project**.
3. Escolha um nome (ex: `minhas-receitas`), defina uma senha forte para o banco e selecione a região **South America (São Paulo)** (`sa-east-1`) para menor latência no Brasil.
4. Aguarde ~1–2 minutos até o projeto ficar pronto.

---

## Passo 2 — Criar tabelas, RLS, Storage e RPCs

1. No painel lateral do Supabase, clique em **SQL Editor** → **New query**.
2. Abra o arquivo `supabase/migrations/001_initial_schema.sql` deste repositório e copie todo o conteúdo.
3. Cole no SQL Editor do Supabase e clique em **Run**.
4. Você verá a confirmação `Success. No rows returned`. Isso cria:
   - Todas as tabelas (`profiles`, `recipes`, `recipe_ingredients`, `recipe_steps`, `cookbooks`, `cookbook_members`, `cookbook_invites`, `cookbook_recipes`);
   - As políticas de segurança (**Row Level Security**);
   - O bucket público `recipe-covers` no **Storage** (para capas WebP);
   - As funções transacionais de clonagem e convite.

---

## Passo 3 — Configurar Autenticação (E-mail e Google)

### 3.1 URLs de redirecionamento
1. No Supabase, vá em **Authentication** → **URL Configuration**.
2. Em **Site URL**, coloque:
   ```text
   http://localhost:3000
   ```
   *(Depois do deploy na Vercel, troque para a URL de produção, ex: `https://minhas-receitas.vercel.app`.)*
3. Em **Redirect URLs**, adicione:
   ```text
   http://localhost:3000/auth/callback
   ```

### 3.2 E-mail / Senha e Magic Link
- Já vêm habilitados por padrão em **Authentication** → **Providers** → **Email**.
- *Dica para testar mais rápido localmente*: se não quiser confirmar e-mail ao criar contas de teste, desative temporariamente **Confirm email** em *Providers → Email*.

### 3.3 Login com Google (opcional, leva ~3 minutos)
1. Acesse o [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Crie um projeto (ou selecione um existente) e configure a **Tela de permissão OAuth** (tipo *Externo*).
3. Clique em **Criar credenciais** → **ID do cliente OAuth** → tipo **Aplicativo da Web**.
4. Em **URIs de redirecionamento autorizados**, cole a *Callback URL* que aparece no Supabase em **Authentication → Providers → Google** (formato: `https://<SEU-PROJECT-REF>.supabase.co/auth/v1/callback`).
5. Copie o **Client ID** e o **Client Secret** gerados pelo Google e cole em **Supabase → Authentication → Providers → Google**, ativando o toggle **Enable Sign in with Google** e clicando em **Save**.

---

## Passo 4 — Configurar variáveis de ambiente (`.env.local`)

1. No painel do Supabase, vá em **Project Settings** (engrenagem) → **API**.
2. Copie:
   - **Project URL**
   - **anon / public key** (ou *Publishable key*)
3. Na raiz deste projeto, copie `.env.example` para `.env.local`:
   ```powershell
   Copy-Item .env.example .env.local
   ```
4. Edite `.env.local` com os seus valores:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon-aqui
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

---

## Passo 5 — Rodar o projeto localmente

```powershell
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador!

### Scripts úteis
- `npm run dev` — inicia o servidor de desenvolvimento.
- `npm run test:parser` — executa os testes unitários do parser de texto livre PT-BR.
- `npm run typecheck` — verifica tipagem TypeScript.
- `npm run build` — gera o build de produção.

---

## Passo 6 — Deploy gratuito na Vercel (para instalar como PWA no celular)

1. Suba o repositório para o GitHub.
2. Acesse [vercel.com](https://vercel.com) → **Add New Project** → importe o repositório.
3. Em **Environment Variables**, adicione as mesmas 3 variáveis do `.env.local` (com `NEXT_PUBLIC_SITE_URL` apontando para a URL da Vercel).
4. Clique em **Deploy**.
5. Volte no **Supabase → Authentication → URL Configuration** e adicione `https://<seu-app>.vercel.app/auth/callback` nas **Redirect URLs** e atualize a **Site URL**.
6. Abra o link no Chrome (Android) ou Safari (iOS) e toque em **Adicionar à tela inicial** para usar como aplicativo!
