import { Heart } from "lucide-react";

import { cn } from "@/lib/utils";

/** The shop's name in a loopy script with a floating heart. */
export function BlushLogo({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 leading-none", className)}>
      <Heart aria-hidden className="bl-float size-[1.15em] fill-brand-yellow text-brand-yellow" style={{ "--r": "-8deg" } as React.CSSProperties} />
      <span className="bl-script text-[1.9em] text-bl-berry">{name}</span>
      <span aria-hidden className="bl-sparkle bl-twinkle -ml-0.5 -translate-y-2 text-[0.55em] text-brand-yellow" />
    </span>
  );
}
