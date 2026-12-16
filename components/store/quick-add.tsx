"use client";

import { toast } from "sonner";

import { addToCart, openCart } from "@/lib/store/cart";
import { trackPixel } from "@/lib/store/pixels";

/** The "Add" button on a product card: one piece into the cart without leaving the page. */
export function QuickAdd({ code, name, price }: { code: string; name: string; price: number }) {
  return (
    <button
      type="button"
      aria-label={`Add ${name} to cart`}
      className="inline-flex h-9 shrink-0 items-center rounded-full border-[1.5px] border-brand-ink bg-white px-3.5 text-[13px] font-bold text-brand-ink transition-colors outline-none hover:bg-brand-ink hover:text-white focus-visible:ring-3 focus-visible:ring-ring/30 active:translate-y-px"
      onClick={() => {
        addToCart(code, 1);
        trackPixel("AddToCart", { value: price });
        toast.success("Added to cart", { description: name, action: { label: "View", onClick: openCart } });
      }}
    >
      Add
    </button>
  );
}
