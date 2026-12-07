# Plano de Produto e Arquitetura — Livro de Receitas (PWA)

> [!NOTE]
> Este plano consolida todas as decisões definidas na entrevista de planejamento para um aplicativo **PWA multiusuário** focado em agilidade na cozinha, medidas precisas e compartilhamento prático com amigos e família.

---

## 1. Visão Geral das Decisões

| Dimensão | Decisão Definida |
| :--- | :--- |
| **Plataforma** | **PWA instalável** (Android, iOS e Desktop) via navegador |
| **Usuários** | **Multiusuário completo** desde o início (Google + E-mail/Senha ou Magic Link) |
| **Privacidade** | Receitas **privadas por padrão** |
| **Compartilhamento** | 1) Link público/"não listado" (ver sem conta + clonar cópia independente)<br>2) Texto formatado + Card/imagem para WhatsApp<br>3) Livros colaborativos com papéis (`Dono`, `Editor`, `Leitor`) via link de convite revogável |
| **Recursos de Cozinha** | Ingredientes estruturados + ajuste de porções, conversor rápido de medidas (xícaras/colheres ↔ g/ml) e timers embutidos |
| **Cadastro** | Formulário manual rápido + **"Colar texto livre"** com parser por regras (zero custo de IA) |
| **Mídia** | Foto de capa opcional comprimida para **WebP** no cliente antes do upload |
| **Offline** | **Leitura offline** das receitas já abertas/salvas em cache; escrita/edição exige internet |
| **Stack Técnica** | **Next.js (App Router + TypeScript + Tailwind)** na Vercel + **Supabase** (PostgreSQL, Auth, Storage, RLS) |

---

## 2. Arquitetura do Sistema

```mermaid
flowchart TD
    User["Celular / Desktop (PWA Instalável)"]
    SW["Service Worker + Cache Local (IndexedDB)"]
    Next["Next.js App Router (Vercel)"]
    OG["Open Graph / Gerador de Card (@vercel/og)"]
    Auth["Supabase Auth (Google + Email)"]
    DB["Supabase PostgreSQL + RLS"]
    Storage["Supabase Storage (Capas WebP)"]

    User --> SW
    SW -->|Leitura offline| User
    User -->|Online / Navegação| Next
    Next -->|SSR /r/slug para WhatsApp| OG
    Next --> Auth
    Next --> DB
    User -->|Upload WebP comprimido| Storage
    Next -->|Leitura de imagens| Storage
```

### Por que essa arquitetura?
- **Custo inicial zero (Free Tier)**: Vercel Hobby + Supabase Free suportam tranquilamente uso pessoal, família e dezenas de usuários.
- **Preview rico no WhatsApp**: Rotas públicas `/r/[share_token]` usam Server-Side Rendering (`generateMetadata`) no Next.js para entregar título, rendimento, tempo e foto de capa como tags Open Graph.
- **Segurança no banco (RLS)**: As regras de quem pode ler ou editar uma receita privada, compartilhada por link ou pertencente a um livro colaborativo ficam diretamente no PostgreSQL via **Row Level Security**, eliminando risco de vazamento no frontend.

---

## 3. Modelagem de Dados (PostgreSQL / Supabase)

```mermaid
erDiagram
    profiles ||--o{ recipes : "cria (owner_id)"
    profiles ||--o{ cookbooks : "cria (owner_id)"
    cookbooks ||--o{ cookbook_members : "tem membros"
    profiles ||--o{ cookbook_members : "participa"
    cookbooks ||--o{ cookbook_invites : "gera convites"
    cookbooks ||--o{ cookbook_recipes : "contém"
    recipes ||--o{ cookbook_recipes : "está em"
    recipes ||--o{ recipe_ingredients : "tem"
    recipes ||--o{ recipe_steps : "tem"

    profiles {
        uuid id PK
        text display_name
        text avatar_url
        timestamptz created_at
    }

    recipes {
        uuid id PK
        uuid owner_id FK
        text title
        text description
        text cover_image_path
        int servings
        int prep_time_min
        text[] tags
        text visibility "private | unlisted"
        text share_token UK
        uuid cloned_from_id FK
        text original_author_name
        timestamptz updated_at
    }

    recipe_ingredients {
        uuid id PK
        uuid recipe_id FK
        int position
        text group_name
        numeric quantity
        text unit
        text name
        text note
    }

    recipe_steps {
        uuid id PK
        uuid recipe_id FK
        int step_number
        text instruction
        int timer_seconds
    }

    cookbooks {
        uuid id PK
        uuid owner_id FK
        text title
        text description
        timestamptz created_at
    }

    cookbook_members {
        uuid cookbook_id FK
        uuid user_id FK
        text role "owner | editor | viewer"
        timestamptz joined_at
    }

    cookbook_invites {
        uuid id PK
        uuid cookbook_id FK
        text token UK
        text role "editor | viewer"
        boolean is_active
        timestamptz expires_at
    }

    cookbook_recipes {
        uuid cookbook_id FK
        uuid recipe_id FK
        uuid added_by FK
        timestamptz added_at
    }
```

### Regras de Acesso (Row Level Security — RLS)
1. **Leitura de `recipes`**:
   - Permitida se `auth.uid() = owner_id` (dono);
   - OU se `visibility = 'unlisted'` (acessada via `share_token` específico — **nunca** listável em buscas globais);
   - OU se a receita está vinculada em `cookbook_recipes` a um livro onde `auth.uid()` existe em `cookbook_members`.
2. **Escrita/Edição de `recipes`**:
   - Permitida se `auth.uid() = owner_id`;
   - OU se a receita pertence a um livro colaborativo onde `auth.uid()` tem papel `owner` ou `editor`.
3. **Exclusão de `recipes`**:
   - Apenas `owner_id` (ou `owner` do livro pode remover a receita do livro sem apagar a cópia pessoal do autor).

---

## 4. Fluxos de Compartilhamento

### A. Link Compartilhável ("Não listado")
- O dono ativa o toggle **"Compartilhar via link"** na receita.
- O sistema gera um `share_token` curto e imprevisível (ex: `nanoid(10)` -> `/r/k8p2x9m4q1`) e define `visibility = 'unlisted'`.
- **Quem abre sem conta**: vê a receita completa, pode ajustar porções, usar o conversor de medidas e disparar timers.
- **Quem abre logado**: vê o botão **"Salvar no meu livro"**, que executa uma função transacional (RPC no Supabase) clonando `recipes`, `recipe_ingredients` e `recipe_steps` com `owner_id = auth.uid()`, `visibility = 'private'` e guardando `original_author_name` para crédito. Alterações futuras são 100% independentes.
- O dono pode **desativar o link** a qualquer momento (`visibility = 'private'`).

### B. Compartilhamento para WhatsApp (Texto + Card)
- **Texto formatado**: botão "Copiar para WhatsApp" gera mensagem limpa com negrito (`*Título*`), porções (já respeitando o multiplicador atual!), lista de ingredientes com bullets, modo de preparo numerado e o link (se estiver compartilhada). Usa `navigator.share()` no celular (abre direto o menu nativo do WhatsApp) com fallback para clipboard.
- **Card de imagem**: endpoint `/api/recipes/[id]/card` (usando `next/og`) gera uma imagem 1080×1350 (proporção vertical ideal para WhatsApp/Stories) com foto de capa, título, tempo, porções e lista resumida de ingredientes para baixar ou enviar via Web Share API (`files`).

### C. Livros Colaborativos (ex: "Receitas da Família")
- O dono do livro gera um **Link de Convite** escolhendo o papel (`Editor` ou `Leitor`): `/convite/[token]`.
- O dono envia o link no grupo do WhatsApp; quem clicar faz login (se ainda não estiver) e entra automaticamente em `cookbook_members`.
- O dono pode **revogar o link de convite** (`is_active = false`), alterar o papel de um membro ou remover membros a qualquer momento.

---

## 5. Motor de Cozinha (Medidas, Parser e Timers)

### 1. Ajuste Dinâmico de Porções
- Armazenando `quantity` como número (`numeric`) e `unit` normalizada (`g`, `ml`, `xic`, `cs`, `cc`, `un`, `a_gosto`), o frontend calcula `quantity * (porcoesDesejadas / porcoesBase)`.
- Formatação inteligente para cozinha brasileira: converte decimais comuns em frações legíveis (`0.5` → `½`, `0.25` → `¼`, `0.33` → `⅓`, `1.5` → `1 ½`) para xícaras/colheres/unidades, e arredonda gramas/ml para valores práticos.

### 2. Conversor Rápido de Medidas (PT-BR)
- Tabela embutida no cliente (sem precisar de internet) com equivalências culinárias brasileiras:
  - Volume padrão: 1 xícara = 240 ml, 1 colher de sopa = 15 ml, 1 colher de chá = 5 ml.
  - Densidades por ingrediente (busca inteligente pelo nome do ingrediente na receita): farinha de trigo (~120g/xíc), açúcar refinado (~180g/xíc), açúcar mascavo (~150g/xíc), manteiga (~200g/xíc), arroz cru (~190g/xíc), aveia (~90g/xíc), cacau em pó (~90g/xíc), etc.
- Disponível tanto em um botão rápido ao lado de cada ingrediente quanto em um modal/gaveta de conversor livre.

### 3. Parser de "Colar Texto Livre" (Zero IA)
- Permite colar uma receita direto do Bloco de Notas / Keep / WhatsApp.
- Algoritmo client-side em TypeScript (com testes unitários):
  1. Separa blocos por palavras-chave (`Ingredientes`, `Modo de preparo`, `Preparo`, `Recheio`, `Cobertura`).
  2. Em cada linha de ingrediente, extrai com regex: frações (`1/2`, `½`, `1 1/2`, `2,5`), unidades brasileiras (`xícara(s)`, `colher(es) de sopa/chá/sobremesa`, `g`, `kg`, `ml`, `l`, `lata`, `pitada`, `a gosto`) e o nome/observação.
  3. Nos passos, detecta automaticamente expressões de tempo (`25 min`, `1 hora e 30`, `40 minutos`, `30s`) e sugere `timer_seconds`.
  4. Mostra uma tela de **pré-visualização editável** antes de salvar para o usuário corrigir qualquer detalhe.

### 4. Timers Embutidos
- Cada passo com tempo detectado/cadastrado exibe um chip clicável (ex: `⏱ 25 min`).
- Suporte a **múltiplos timers simultâneos** em uma barra flutuante persistente (você pode navegar entre ingredientes e passos sem perder o cronômetro).
- Baseado em `targetEndTime = Date.now() + durationMs` (assim o timer não atrasa se o celular bloquear a tela), com alerta sonoro (Web Audio API) + vibração (`navigator.vibrate`) + notificação local quando permitido.

---

## 6. Estratégia PWA e Leitura Offline

- **Instalação**: `manifest.webmanifest` configurado com ícones maskable, `display: "standalone"` e tema visual próprio.
- **Cache de assets**: Service Worker (via `@serwist/next`) faz cache do shell do aplicativo (JS, CSS, fontes, ícones).
- **Cache de dados (Leitura Offline)**:
  - **TanStack Query + Persister em IndexedDB**: toda receita aberta pelo usuário (e a listagem do seu livro) é salva automaticamente no IndexedDB.
  - Indicador visual discreto quando o aparelho está sem conexão (`Modo offline — somente leitura`), desabilitando botões de edição/salvamento/compartilhamento até a internet voltar.
  - Compressão de imagem no cliente (`browser-image-compression` ou Canvas API para WebP, max 1200px, ~100–200KB) antes do upload ao Supabase Storage, mantendo carregamento rápido e cache leve.

---

## 7. Roadmap Sugerido (Fases de Implementação)

### Fase 1 — Fundação & Livro Pessoal (MVP Core)
- Setup Next.js + Tailwind + TypeScript + PWA (`manifest` + Service Worker).
- Setup Supabase (schema SQL, migrations, RLS, Storage bucket para capas).
- Autenticação (Google + E-mail/Senha ou Magic Link).
- CRUD completo de receitas (formulário estruturado + upload de capa WebP + tags + busca por título/ingrediente).
- Parser de **"Colar texto livre"** para migrar receitas do bloco de notas.

### Fase 2 — Experiência na Cozinha & Offline
- Ajuste dinâmico de porções com formatação de frações.
- Conversor rápido de medidas (com tabela de densidades PT-BR).
- Timers embutidos simultâneos com alerta sonoro.
- Cache de leitura offline (TanStack Query + IndexedDB) + indicador de status de rede.

### Fase 3 — Compartilhamento & Colaboração
- Links públicos/"não listados" (`/r/[token]`) com Open Graph SSR para preview no WhatsApp.
- Clonagem independente de receitas ("Salvar no meu livro").
- Compartilhamento WhatsApp (texto formatado via Web Share API + gerador de card de imagem).
- Livros colaborativos (`owner` / `editor` / `viewer`) e sistema de links de convite revogáveis (`/convite/[token]`).

---

## Próximos Passos

Se esse plano estiver alinhado com o que você imaginou, podemos:
1. **Iniciar a Fase 1** criando o projeto Next.js neste diretório (`receitas`) junto com o schema SQL completo do Supabase; ou
2. **Ajustar algum ponto** do plano (por exemplo, adicionar algum detalhe de design/telas ou mudar a ordem das fases).
