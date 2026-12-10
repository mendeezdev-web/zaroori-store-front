"use client";

import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

/** Minus, the number, plus. Used on the product page, in the cart and in the cart panel. */
export function QtyStepper({ value, onChange, min = 1, max = 99, size = "default", className }: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const box = size === "lg" ? "size-12" : size === "sm" ? "size-8" : "size-10";
  const button = cn("grid place-items-center rounded-full text-brand-ink transition-colors outline-none hover:bg-brand-ink/6 focus-visible:ring-3 focus-visible:ring-ring/20 disabled:pointer-events-none disabled:opacity-30", box);
  return (
    <div className={cn("inline-flex shrink-0 items-center rounded-full border border-brand-ink/15 bg-white", className)}>
      <button type="button" aria-label="Fewer" className={button} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
        <Minus className="size-3.5" />
      </button>
      <span className={cn("text-center text-sm font-medium tabular-nums", size === "sm" ? "w-5" : "w-7")} aria-live="polite">{value}</span>
      <button type="button" aria-label="More" className={button} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
