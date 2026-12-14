export default function RecipeDetailLoading() {
  return (
    <div
      className="md:max-w-4xl md:mx-auto md:px-6 md:pt-6"
      aria-busy="true"
      aria-label="Carregando receita"
    >
      <div className="bg-hero-gradient px-5 pt-5 pb-6 md:rounded-t-[24px] space-y-5">
        <div className="flex items-center justify-between">
          <div className="h-9 w-24 rounded-full bg-white/20 animate-pulse" />
          <div className="h-7 w-20 rounded-full bg-white/20 animate-pulse" />
        </div>
        <div className="space-y-2 pt-2">
          <div className="h-8 w-3/4 rounded-lg bg-white/25 animate-pulse" />
          <div className="h-4 w-1/2 rounded-lg bg-white/20 animate-pulse" />
        </div>
      </div>

      <div className="px-5 md:px-6 py-6 bg-surface md:rounded-b-[24px] space-y-4">
        <div className="h-12 rounded-2xl bg-tint/70 animate-pulse" />
        <div className="space-y-3 pt-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-12 rounded-xl bg-tint/60 animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
