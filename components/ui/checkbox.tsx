"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-brand-ink/25 transition-colors bg-white text-white outline-none focus-visible:ring-3 focus-visible:ring-brand-ink/15 data-checked:border-brand-ink data-checked:bg-brand-ink",
        typeof className === "string" ? className : undefined,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex">
        <Check className="size-3" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
