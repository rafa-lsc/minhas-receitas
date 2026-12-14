import { BookOpen } from "lucide-react";

export default function CookbooksPage() {
  return (
    <div className="md:max-w-3xl md:mx-auto md:px-6 md:pt-6 space-y-5">
      <header className="bg-hero-gradient px-5 py-6 md:rounded-[24px] space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Livros Compartilhados
        </h1>
        <p className="text-xs sm:text-sm text-white/85">
          Coleções colaborativas com família e amigos.
        </p>
      </header>

      <div className="px-5 md:px-0">
        <section className="bg-surface border border-border-subtle rounded-3xl p-8 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-tint text-brand flex items-center justify-center">
            <BookOpen className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-ink">
            Pronto para a Fase 3
          </h2>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            As tabelas, permissões (Dono, Editor e Leitor) e convites por link já estão criados no banco de dados. Na Fase 3 ativaremos a interface completa de criação e convites de livros!
          </p>
        </section>
      </div>
    </div>
  );
}
