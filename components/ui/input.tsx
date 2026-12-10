"use client";

import { Input as InputPrimitive } from "@base-ui/react/input";

import { cn } from "@/lib/utils";

/** The shared look of a text box, for the few places that need a plain <input>, <select> or <textarea>. */
export const fieldClass =
  "h-11 w-full min-w-0 rounded-xl border border-input bg-white px-3.5 text-[15px] text-brand-ink transition-[border-color,box-shadow] outline-none placeholder:text-brand-ink/35 focus-visible:border-brand-ink focus-visible:ring-3 focus-visible:ring-ring/10 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/15 sm:text-sm";

export function Input({ className, ...props }: InputPrimitive.Props) {
  return <InputPrimitive data-slot="input" className={cn(fieldClass, typeof className === "string" ? className : undefined)} {...props} />;
}
