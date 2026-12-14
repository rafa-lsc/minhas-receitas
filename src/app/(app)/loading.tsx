export default function AppLoading() {
  return (
    <div
      className="md:max-w-5xl md:mx-auto md:px-6 md:pt-6 space-y-5"
      aria-busy="true"
      aria-label="Carregando página"
    >
      <div className="bg-hero-gradient px-5 py-6 md:rounded-[24px] space-y-3">
        <div className="h-7 w-48 rounded-lg bg-white/25 animate-pulse" />
        <div className="h-4 w-36 rounded-lg bg-white/20 animate-pulse" />
      </div>
      <div className="px-5 md:px-0 space-y-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-24 rounded-2xl bg-surface border border-border-subtle p-4 flex items-center gap-3.5"
          >
            <div className="w-16 h-16 rounded-xl bg-tint animate-pulse shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/3 rounded-lg bg-tint animate-pulse" />
              <div className="h-3.5 w-1/2 rounded-lg bg-tint/70 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
