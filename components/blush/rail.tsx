"use client";

import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

/** A row that scrolls sideways and snaps, with round arrows on a wide screen. */
export function Rail({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const move = (direction: 1 | -1) => ref.current?.scrollBy({ left: direction * Math.max(260, (ref.current?.clientWidth ?? 600) * 0.8), behavior: "smooth" });
  const arrow = "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-brand-ink shadow-[0_8px_22px_-8px_rgb(181_21_90/0.5)] outline-none transition-transform duration-200 hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/30 lg:grid";
  return (
    <div className="relative">
      <button type="button" aria-label={`${label}: earlier`} className={cn(arrow, "-left-5")} onClick={() => move(-1)}><ChevronLeft aria-hidden className="size-5" /></button>
      <div ref={ref} role="group" aria-label={label} className={cn("bl-rail -mx-5 flex gap-3.5 overflow-x-auto px-5 pt-2 pb-6 sm:gap-5 md:-mx-8 md:px-8", className)}>
        {children}
      </div>
      <button type="button" aria-label={`${label}: later`} className={cn(arrow, "-right-5")} onClick={() => move(1)}><ChevronRight aria-hidden className="size-5" /></button>
    </div>
  );
}
