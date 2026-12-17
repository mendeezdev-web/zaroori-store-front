import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Pill buttons in the store's own colours. Use `buttonVariants` on a link that should look like a button.
 * default is the store's ink colour, brand is its accent: one brand button a screen, for the step that moves the order on.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform] duration-150 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/25 active:translate-y-px disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-brand-ink text-white hover:bg-brand-ink/85",
        brand: "bg-brand-yellow font-semibold text-brand-ink hover:brightness-95",
        // The ink-lined pill of the yellow design: the Add button, the hero's second button, the filter button.
        stroke: "border-[1.5px] border-brand-ink bg-white font-bold text-brand-ink hover:bg-brand-ink hover:text-white",
        // A filter chip that is not switched on.
        chip: "border-brand-ink/12 bg-white font-bold text-brand-ink hover:border-brand-ink",
        outline: "border-brand-ink/15 bg-white text-brand-ink hover:border-brand-ink/40 aria-expanded:border-brand-ink/40",
        secondary: "bg-brand-ink/6 text-brand-ink hover:bg-brand-ink/10",
        ghost: "text-brand-ink hover:bg-brand-ink/6 aria-expanded:bg-brand-ink/6",
        destructive: "bg-destructive/10 text-destructive hover:bg-destructive/15",
        link: "h-auto rounded-none p-0 underline decoration-brand-yellow decoration-2 underline-offset-4 hover:decoration-brand-ink",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-9 gap-1.5 px-3.5 text-[13px]",
        lg: "h-12 px-6 text-[15px]",
        icon: "size-10",
        "icon-sm": "size-8",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({ className, variant = "default", size = "default", ...props }: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive data-slot="button" className={cn(buttonVariants({ variant, size }), typeof className === "string" ? className : undefined)} {...props} />;
}

export { Button, buttonVariants };
