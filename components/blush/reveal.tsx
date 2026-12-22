"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Fades its content up as it scrolls into view. `delay` (ms) staggers a row of them.
 * The hidden state only applies while scripting is on (see globals.css), so nothing is lost without JavaScript.
 */
export function Reveal({ children, delay = 0, className, as: Tag = "div" }: { children: ReactNode; delay?: number; className?: string; as?: ElementType }) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => { el.dataset.in = "true"; };
    if (typeof IntersectionObserver === "undefined") { show(); return; }
    const watcher = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { show(); watcher.disconnect(); }
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={cn("bl-reveal", className)} style={{ "--d": `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}
