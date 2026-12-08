"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";

import { cn } from "@/lib/utils";

export function RadioGroup({ className, ...props }: RadioGroupPrimitive.Props) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      className={cn("grid gap-2", typeof className === "string" ? className : undefined)}
      {...props}
    />
  );
}

export function RadioGroupItem({ className, ...props }: Radio.Root.Props) {
  return (
    <Radio.Root
      data-slot="radio-group-item"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-full border border-brand-ink/25 bg-white outline-none focus-visible:ring-3 focus-visible:ring-brand-ink/15 data-checked:border-brand-ink",
        typeof className === "string" ? className : undefined,
      )}
      {...props}
    >
      <Radio.Indicator className="size-2 rounded-full bg-brand-ink" />
    </Radio.Root>
  );
}
