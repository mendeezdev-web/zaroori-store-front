import { cn } from "@/lib/utils";

/**
 * "zaroori" wordmark: heavy lowercase Inter, with the dot of the final i in brand yellow.
 * The final i is a real glyph, painted with a hard two-colour gradient clipped to the text:
 * yellow above 0.28em (the dot), the word colour below it (the stem). In Inter ExtraBold the
 * gap between dot and stem runs from about 0.24em to 0.31em, so 0.28em splits it cleanly.
 * Size it with font-size (text-xl, text-3xl, ...): everything scales in em.
 */
export function Wordmark({ tone = "ink", className }: { tone?: "ink" | "white"; className?: string }) {
  const stem = tone === "white" ? "#ffffff" : "var(--color-brand-ink)";
  return (
    <span
      aria-label="Zaroori"
      role="img"
      className={cn(
        "inline-flex items-baseline leading-none font-extrabold tracking-[-0.045em] whitespace-nowrap select-none",
        tone === "white" ? "text-white" : "text-brand-ink",
        className,
      )}
    >
      <span aria-hidden>zaroor</span>
      <span
        aria-hidden
        className="inline-block bg-clip-text leading-none text-transparent"
        style={{ backgroundImage: `linear-gradient(var(--color-brand-yellow) 0.28em, ${stem} 0.28em)` }}
      >
        i
      </span>
    </span>
  );
}

/**
 * Square mark for tight spots (collapsed sidebar, phone top bar, app icon).
 * Same ink-on-yellow tile as public/icons, so the PWA icon and the in-app mark match.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-lg bg-brand-yellow pb-[0.1em] text-[1.15rem] leading-none font-extrabold tracking-tight text-brand-ink",
        className,
      )}
    >
      z
    </span>
  );
}
