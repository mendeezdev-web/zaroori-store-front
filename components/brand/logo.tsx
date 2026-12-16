import { cn } from "@/lib/utils";

/**
 * "zaroori." wordmark: heavy lowercase in the heading face, closed with a full stop in brand yellow.
 * Size it with font-size (text-xl, text-3xl, ...): everything scales in em.
 */
export function Wordmark({ tone = "ink", className }: { tone?: "ink" | "white"; className?: string }) {
  return (
    <span
      aria-label="Zaroori"
      role="img"
      className={cn("inline-flex items-baseline font-serif leading-none whitespace-nowrap select-none", tone === "white" ? "text-white" : "text-brand-ink", className)}
    >
      <span aria-hidden>zaroori</span>
      <span aria-hidden className="text-brand-yellow">.</span>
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
