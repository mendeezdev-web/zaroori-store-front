import type { ReactNode } from "react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The heading block at the top of a page: a small label, the title, and a line under it. */
export function PageIntro({
  eyebrow,
  title,
  lede,
  children,
  className,
}: {
  eyebrow: ReactNode;
  title: string;
  lede?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("max-w-3xl", className)}>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-3 font-serif text-4xl leading-[1.05] tracking-tight text-balance sm:text-5xl md:text-6xl">{title}</h1>
      {lede && <p className="mt-4 max-w-2xl text-base leading-relaxed text-pretty text-brand-ink/65 md:mt-5 md:text-lg">{lede}</p>}
      {children}
    </header>
  );
}

/** Shown where a list would be when there is nothing to list: an icon, one line, one way on. */
export function EmptyState({ icon, children, action, href = "/shop", className }: { icon: ReactNode; children: ReactNode; action: string; href?: string; className?: string }) {
  return (
    <div className={cn("panel flex flex-col items-center px-6 py-14 text-center md:py-20", className)}>
      <span className="grid size-14 place-items-center rounded-full bg-brand-ink/6 text-brand-ink/60 [&_svg]:size-6">{icon}</span>
      <p className="mt-5 max-w-sm text-base leading-relaxed text-brand-ink/65">{children}</p>
      <Link href={href} className={cn(buttonVariants({ variant: "default", size: "lg" }), "mt-6")}>
        {action}
      </Link>
    </div>
  );
}
