# Plano de Design e Identidade Visual — Minhas Receitas (PWA)

> [!NOTE]
> Este plano define a nova identidade visual e o sistema de design do aplicativo **Minhas Receitas** com base no protótipo do Figma (`PWA` — página `Receitas`, nós `8:3`, `11:26` e `24:2`). Ele substitui a direção visual anterior (papel quente `#FAF7F2` + serifada `Fraunces`) antes de avançarmos para a Fase 2 e Fase 3 do roadmap.

---

## 1. Direção Visual e Marca

### Conceito
Uma identidade **limpa, vibrante e funcional**, construída sobre alto contraste entre **branco puro**, **azul royal vibrante** e **azul petróleo profundo** — transmitindo clareza editorial na leitura e agilidade no uso com o celular na cozinha.

### Novo Logo (`node-id: 8:3`)
- **Símbolo**: Livro de receitas em azul royal levemente inclinado (`8°`), com lombada/contracapa em azul petróleo escuro, folhas brancas, fita marcadora azul e chapéu de chef branco centralizado na capa.
- **Container de ícone (App Icon / PWA)**: Quadrado com cantos bem arredondados (`rounded-3xl` / `24px`) sobre fundo azul gelo (`#E8F2FB`).
- **Aplicações**:
  - Ícone do PWA (`public/icon.svg`, `manifest.ts` — `any` e `maskable`).
  - Favicon e Apple Touch Icon.
  - Cabeçalho da tela de Login e da Sidebar Desktop.

---

## 2. Design Tokens

### 2.1 Paleta de Cores

| Token Semântico | Light Mode (Figma) | Dark Mode (Adaptado) | Uso Principal |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FFFFFF` | `#0B1320` | Fundo principal das telas |
| `--bg-surface` | `#FFFFFF` | `#111C2E` | Cards, modais, aba ativa |
| `--bg-tint` | `#E8F2FB` | `#16253D` | Fundo do logo, superfícies suaves, chips inativos |
| `--bg-metric` | `rgba(190, 219, 244, 0.35)` (`#BEDBF459`) | `rgba(126, 191, 246, 0.12)` | Card de métricas (Dificuldade, Tempo, Rendimento) |
| `--brand-primary` | `#1545D4` | `#5B87FF` | Cor principal da marca, texto da aba ativa, valores de métricas, estrelas preenchidas, borda de checkbox, CTAs |
| `--brand-primary-hover` | `#1037B0` | `#7499FF` | Estado hover/pressed de CTAs |
| `--brand-nav` | `#2F5AD9` | `#1A3485` | Barra de navegação inferior (mobile) e acento de navegação |
| `--brand-sky` | `#7EBFF6` | `#2557A7` | Cor inicial do gradiente do cabeçalho hero |
| `--text-primary` | `#093D59` | `#E8F2FB` | Títulos, descrições, ingredientes, modo de preparo, links, texto dos pills |
| `--text-secondary` | `#3B6780` | `#9BB5C9` | Textos auxiliares, placeholders, subtítulos discretos |
| `--border-photo` | `#1A5A7B` | `#3C7899` | Borda de `1px` da foto de capa da receita |
| `--border-subtle` | `#D6E6F5` | `#223654` | Divisores, bordas de inputs e cards |
| `--border-on-hero` | `rgba(255, 255, 255, 0.55)` | `rgba(255, 255, 255, 0.35)` | Borda da aba inativa sobre o gradiente |
| `--status-danger` | `#C63636` | `#F06A6A` | Ações destrutivas (excluir) e erros |

### 2.2 Gradiente Assinatura (Hero Header)
```css
/* Light */
--hero-gradient: linear-gradient(151.64deg, #7EBFF6 3.25%, #1545D4 103.25%);

/* Dark */
--hero-gradient-dark: linear-gradient(151.64deg, #2557A7 3.25%, #0E2A7A 103.25%);
```

### 2.3 Tipografia
- **Fonte única**: **`Inter`** (via `next/font/google`, pesos `400`, `500`, `600`, `700`, estilos `normal` e `italic`).
- Substitui `Fraunces` e `Plus Jakarta Sans`.

| Estilo | Peso / Estilo | Tamanho | Line-Height | Tracking | Cor | Onde usar |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / Seção** | Bold (`700`) | `36px` (`2.25rem`) | `43px` | `-0.9px` | `--text-primary` | Título da receita, `Ingredientes`, `Modo de preparo` |
| **Subtítulo de Bloco** | Bold (`700`) | `19px` | `25px` | `0` | `--text-primary` | `Referências`, títulos de seções secundárias |
| **Valor de Métrica** | Bold (`700`) | `17px` | `22px` | `0` | `--brand-primary` | `20 min`, `5 unidades` |
| **Navegação / Abas** | SemiBold (`600`) | `14px` | `20px` | `0` | `#FFFFFF` ou `--brand-primary` | Bottom nav, abas `Informações` / `Receita` |
| **Pill / Tag de Topo** | SemiBold (`600`) | `13px` | `18px` | `0` | `--text-primary` | `‹ Voltar`, categoria (`Sobremesas`) |
| **Corpo Editorial (Descrição)** | Regular Italic (`400i`) | `14px` | `21px` | `0` | `--text-primary` | Descrição da receita na aba `Informações` |
| **Corpo de Receita** | Regular (`400`) | `14px` | `18px–21px` | `0` | `--text-primary` | Itens de ingredientes e parágrafos do modo de preparo (leitura rápida sem itálico) |
| **Link / Referência** | Regular (`400`) | `13px` | `18px` | `0` | `--text-primary` | URLs de referência (com `break-words`) |
| **Label de Métrica** | Medium (`500`) | `11px` | `15px` | `0` | `--text-primary` | `Dificuldade`, `Tempo total`, `Rendimento` |

### 2.4 Raios de Borda e Espaçamentos
- **Foto de capa**: `rounded-[16px]` + `border border-[#1A5A7B]`.
- **Pills de cabeçalho**: `rounded-full` (`16px`), padding `6px 12px`, fundo `#FFFFFF`.
- **Abas estilo fichário**: `rounded-t-[10px]` (ativa) / `rounded-t-[9px]` (inativa), altura `36px`.
- **Card de métricas**: `rounded-[12px]`, altura mínima `70px`, padding vertical `10px`.
- **Checkboxes de ingredientes**: `22×22px`, `rounded-[4px]`, borda `1px solid #1545D4`.
- **Barra de navegação inferior**: `rounded-t-[8px]`, fundo `#2F5AD9`.
- **Margem lateral padrão (mobile)**: `19px–24px` (`px-5`).

---

## 3. Especificação das Telas Principais

### 3.1 Tela de Detalhe da Receita (`11:26` e `24:2`)

Esta é a maior mudança de layout e arquitetura de informação em relação à implementação atual:

1. **Cabeçalho Hero Azul (fixo ao topo do scroll do artigo)**:
   - Fundo com `--hero-gradient` cobrindo desde o topo até a base das abas.
   - **Linha superior**:
     - Esquerda: botão pill branco `‹ Voltar`.
     - Direita: pill branco com a categoria/primeira tag da receita (ex: `Sobremesas`) + botão discreto `⋮` em pill branco ao lado da categoria (para Editar / Excluir / Compartilhar sem poluir o topo).
   - **Foto de capa**:
     - Proporção `16:10` (no mobile ~`224px` de altura), `rounded-[16px]`, borda `1px solid #1A5A7B`.
     - Quando não houver foto, exibir placeholder elegante em `#E8F2FB` com o ícone do livro/chapéu de chef.
   - **Abas estilo fichário (encaixadas na borda inferior do gradiente)**:
     - **Aba 1: `Informações`**
     - **Aba 2: `Receita`**
     - Aba ativa em fundo branco `#FFFFFF` fundindo-se perfeitamente com o conteúdo abaixo, texto em `#1545D4`.
     - Aba inativa transparente com borda branca translúcida (`#FFFFFF8C`) e texto branco `#FFFFFF`.

2. **Conteúdo da Aba `Informações` (`11:26`)**:
   - **Título da receita** (`36px Bold #093D59`) + **Descrição** (`14px Italic #093D59`).
   - **Card de resumo em 3 colunas** (`bg-[#BEDBF4]/35 rounded-[12px]`):
     - **Dificuldade**: 5 estrelas (preenchidas `#1545D4`, vazias com contorno `#1545D4`) + label `Dificuldade`.
     - **Tempo total**: ex. `20 min` + label `Tempo total`.
     - **Rendimento**: ex. `5 unidades` + label `Rendimento`.
   - **Seção `Referências`**:
     - Exibida quando houver links cadastrados; cada URL renderizada como link clicável (`target="_blank" rel="noopener noreferrer"`).
   - **Tags adicionais** (se a receita tiver mais de uma tag além da exibida no topo): chips discretos em `#E8F2FB` com texto `#093D59`.

3. **Conteúdo da Aba `Receita` (`24:2`)**:
   - **Ingredientes** e **Modo de preparo** juntos na mesma aba (rolagem contínua, evitando trocas constantes de aba com a mão suja na cozinha).
   - **Bloco `Ingredientes`**:
     - Título `Ingredientes` (`36px Bold #093D59`).
     - Lista limpa sem cards individuais: checkbox `22×22px` (`border-[#1545D4] rounded-[4px]`) à esquerda + texto em `14px Regular #093D59`. Ao marcar, o checkbox preenche em `#1545D4` com check branco e o texto recebe `line-through opacity-55`.
     - *Preparado para Fase 2*: barra compacta em `#E8F2FB` logo abaixo do título para ajustar porções (`-` / `+`) e abrir o conversor de medidas.
   - **Bloco `Modo de preparo`**:
     - Título `Modo de preparo` (`36px Bold #093D59`).
     - Parágrafos limpos espaçados (`space-y-4`) em `14px Regular #093D59`.
     - *Preparado para Fase 2*: chips de timer (`⏱ 10 min`) clicáveis em `#E8F2FB` / `#1545D4` abaixo dos passos com tempo.
   - **Adaptação Desktop (`md:+`)**:
     - O hero azul fica contido em um card arredondado no topo (ou faixa superior elegante) e, na aba `Receita`, Ingredientes e Modo de preparo podem ficar em 2 colunas (`5/7`) para aproveitar telas largas.

---

### 3.2 Navegação Global (`AppShell`)

- **Bottom Navigation Bar (Mobile)** — fiel ao Figma (`11:28`):
  - Fundo sólido `#2F5AD9`, cantos superiores arredondados (`rounded-t-[8px]`), altura ~`80–88px` + `env(safe-area-inset-bottom)`.
  - 3 itens centralizados com ícones vetoriais brancos (`chef-toque` para **Receitas**, `open-book` para **Livros**, `profile` para **Perfil**) e label `14px SemiBold` branco.
  - Item ativo com destaque visual limpo (opacidade `100%` + indicador sutil de fundo translúcido branco `bg-white/15 rounded-xl`), itens inativos em `opacity-75`.
- **Sidebar (Desktop)**:
  - Lateral fixa com o novo **Logo** no topo, itens de navegação alinhados à paleta azul (`#1545D4` / `#E8F2FB`) e botão primário `+ Nova receita` em `#1545D4`.
- **Botão Flutuante (`+`) no Mobile**:
  - Exibido nas telas de listagem (`/` e `/livros`), oculto no detalhe da receita e no editor para manter a tela limpa como no Figma.
  - Estilo: fundo `#1545D4`, ícone branco, sombra azulada suave, posicionado acima da barra `#2F5AD9`.

---

### 3.3 Extensão do Design System para as Demais Telas

Para manter 100% de consistência visual em todo o app:

| Tela | Adaptação para a Nova Identidade |
| :--- | :--- |
| **Listagem de Receitas (`/`)** | Faixa de topo com gradiente azul (compacta) ou cabeçalho branco limpo com o novo logo + campo de busca com borda `#D6E6F5` e foco `#1545D4`. Chips de categorias em `#E8F2FB` (ativo `#1545D4` com texto branco). Cards de receita brancos, borda `#D6E6F5`, foto `rounded-[12px]`, título `Inter Bold #093D59`, tempo/rendimento em `#1545D4` e badge de dificuldade (estrelas). |
| **Login (`/login`)** | Topo com o novo **Logo** (`8:3`) centralizado, título `Inter Bold #093D59`, card branco com borda `#D6E6F5`, abas em `#E8F2FB` e CTA principal em `#1545D4`. |
| **Editor / Nova Receita (`/receitas/nova`, `/editar`)** | Inputs limpos em branco/azul gelo com foco `#1545D4`. Adição dos novos campos do Figma: **Dificuldade (seletor de 1 a 5 estrelas)**, **Unidade de rendimento** (ex: `porções`, `unidades`, `fatias`) e **Referências (lista de URLs)**. |
| **Livros (`/livros`) e Perfil (`/perfil`)** | Títulos `Inter Bold #093D59`, cards em `#FFFFFF` com borda `#D6E6F5`, ícones em `#E8F2FB` / `#1545D4` e seletor de tema alinhado à nova paleta. |

---

## 4. Ajustes Necessários no Banco de Dados e Tipos

O design do Figma introduz **3 novos dados** na tela de informações da receita que precisam ser adicionados via migration no Supabase e em `src/types/database.ts`:

| Campo em `recipes` | Tipo SQL | Padrão | Finalidade no Design |
| :--- | :--- | :--- | :--- |
| `difficulty` | `smallint` (`CHECK (difficulty BETWEEN 1 AND 5)`) | `NULL` | Exibição das 5 estrelas no card de métricas |
| `yield_unit` | `text` | `'porções'` | Permitir `"5 unidades"`, `"8 fatias"`, `"6 porções"`, etc. |
| `reference_urls` | `text[]` | `'{}'` | Exibição da seção `"Referências"` na aba `Informações` |

> [!TIP]
> O campo `description` já existe na tabela `recipes` e em `src/types/database.ts` — basta exibi-lo na nova aba `Informações` e garantir edição prática no formulário.

---

## 5. Plano de Implementação do Redesign (Ordem Sugerida)

1. **Etapa 1 — Fundação Visual & Assets**
   - Baixar/incorporar os SVGs oficiais do Figma: **Logo** (`public/icon.svg` + componente `<BrandLogo />`) e ícones da barra inferior (`chef-toque`, `open-book`, `profile`).
   - Atualizar `src/app/layout.tsx` (trocar `Fraunces` + `Plus_Jakarta_Sans` por `Inter`, atualizar `themeColor`).
   - Atualizar `src/app/manifest.ts` (`background_color: "#E8F2FB"`, `theme_color: "#2F5AD9"`).
   - Refatorar `src/app/globals.css` com os novos tokens semânticos (`--brand-primary`, `--brand-nav`, `--hero-gradient`, `--text-primary`, `--bg-tint`, `--bg-metric`, suporte Light/Dark).

2. **Etapa 2 — Migration & Modelo de Dados**
   - Criar migration SQL no Supabase adicionando `difficulty`, `yield_unit` e `reference_urls` em `recipes`.
   - Atualizar `src/types/database.ts` e o formulário `src/components/recipe-editor.tsx` para suportar esses 3 campos.

3. **Etapa 3 — Navegação Global (`AppShell`)**
   - Redesign da barra inferior mobile (`#2F5AD9`, cantos arredondados superiores, ícones vetoriais brancos do Figma).
   - Atualização da sidebar desktop com o novo `<BrandLogo />` e nova paleta.
   - Ajustar visibilidade do FAB `+` (ocultar na tela de detalhe da receita).

4. **Etapa 4 — Tela de Detalhe da Receita (`RecipeDetailView`)**
   - Implementar o Hero com gradiente azul (`#7EBFF6` → `#1545D4`), pills brancos (`‹ Voltar` + categoria + menu de ações), foto `rounded-[16px]` com borda `#1A5A7B` e abas estilo fichário (`Informações` | `Receita`).
   - Implementar aba `Informações` (título, descrição, card de métricas 3 colunas com estrelas/tempo/rendimento, seção `Referências`).
   - Implementar aba `Receita` (Ingredientes com checkboxes `22×22px` `#1545D4` + Modo de preparo unificados na mesma aba).

5. **Etapa 5 — Alinhamento das Demais Telas**
   - Atualizar `RecipeListView` (`/`), `LoginPage` (`/login`), `CookbooksPage` (`/livros`), `ProfilePage` (`/perfil`) e `ModalDialog` para os novos tokens e tipografia `Inter`.
   - Validar build (`npm run build`), `typecheck` e revisão visual em mobile e desktop (Light e Dark Mode).
