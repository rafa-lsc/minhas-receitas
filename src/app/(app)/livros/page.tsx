import { FolderHeart } from "lucide-react";

export default function CookbooksPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          Livros Compartilhados
        </h1>
        <p className="text-xs sm:text-sm text-ink-muted">
          Coleções colaborativas com família e amigos.
        </p>
      </header>

      <section className="bg-surface border border-border-subtle rounded-3xl p-8 text-center space-y-3">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-blue/12 text-slate-blue flex items-center justify-center">
          <FolderHeart className="w-7 h-7" strokeWidth={1.75} />
        </div>
        <h2 className="font-display text-xl font-semibold text-ink">
          Pronto para a Fase 3
        </h2>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          As tabelas, permissões (Dono, Editor e Leitor) e convites por link já estão criados no banco de dados. Na Fase 3 ativaremos a interface completa de criação e convites de livros!
        </p>
      </section>
    </div>
  );
}
