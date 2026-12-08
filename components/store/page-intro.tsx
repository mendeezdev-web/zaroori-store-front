export function PageIntro({ eyebrow, title, lede }: { eyebrow: string; title: string; lede: string }) {
  return (
    <header className="max-w-2xl">
      <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">{eyebrow}</p>
      <h1 className="mt-3 font-serif text-5xl leading-[1.02] tracking-tight md:text-6xl">{title}</h1>
      <p className="mt-5 text-base leading-relaxed text-brand-ink/60">{lede}</p>
    </header>
  );
}
