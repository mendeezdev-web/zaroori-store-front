"use client";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { addToCart, openCart } from "@/lib/store/cart";
import { trackPixel } from "@/lib/store/pixels";

/** The "Add" button on a product card: one piece into the cart without leaving the page. */
export function QuickAdd({ code, name, price }: { code: string; name: string; price: number }) {
  return (
    <Button
      type="button"
      variant="stroke"
      size="sm"
      aria-label={`Add ${name} to cart`}
      onClick={() => {
        addToCart(code, 1);
        trackPixel("AddToCart", { value: price });
        toast.success("Added to cart", { description: name, action: { label: "View", onClick: openCart } });
      }}
    >
      Add
    </Button>
  );
}
