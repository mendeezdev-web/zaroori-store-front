"use client";

import { Input as InputPrimitive } from "@base-ui/react/input";

import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputPrimitive.Props) {
  return (
    <InputPrimitive
      data-slot="input"
      className={cn(
        "h-10 w-full rounded-lg border border-brand-ink/15 bg-white px-3 text-sm outline-none placeholder:text-brand-ink/40 focus-visible:ring-3 focus-visible:ring-brand-ink/15 disabled:opacity-50",
        typeof className === "string" ? className : undefined,
      )}
      {...props}
    />
  );
}
