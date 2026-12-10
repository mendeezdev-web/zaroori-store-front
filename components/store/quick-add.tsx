"use client";

import { Plus } from "lucide-react";
import { toast } from "sonner";

import { addToCart, openCart } from "@/lib/store/cart";
import { trackPixel } from "@/lib/store/pixels";

/** The round plus on a product photo: one piece into the cart without leaving the page. */
export function QuickAdd({ code, name, price }: { code: string; name: string; price: number }) {
  return (
    <button
      type="button"
      aria-label={`Add ${name} to cart`}
      // Sits on the photo: the photo is 4/5 of the card's width tall, so this keeps it in the photo's corner.
      className="absolute top-0 right-0 mt-[calc(125%-3.25rem)] mr-2.5 grid size-10 place-items-center rounded-full bg-white text-brand-ink shadow-soft ring-1 ring-brand-ink/8 transition duration-200 outline-none hover:bg-brand-ink hover:text-white focus-visible:ring-3 focus-visible:ring-ring/30 active:scale-95 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
      onClick={() => {
        addToCart(code, 1);
        trackPixel("AddToCart", { value: price });
        toast.success("Added to cart", { description: name, action: { label: "View", onClick: openCart } });
      }}
    >
      <Plus className="size-4.5" />
    </button>
  );
}
