"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";

import { addToCart } from "@/lib/store/cart";
import { trackPixel } from "@/lib/store/pixels";

export function AddToCart({ code, stock, price }: { code: string; stock: number; price?: number }) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      <div className="flex h-12 items-center rounded-full border border-brand-ink/15 bg-white">
        <button type="button" aria-label="Fewer" className="grid size-12 place-items-center" onClick={() => setQty((n) => Math.max(1, n - 1))}>
          <Minus className="size-4" />
        </button>
        <span className="w-8 text-center text-sm tabular-nums">{qty}</span>
        <button type="button" aria-label="More" className="grid size-12 place-items-center" onClick={() => setQty((n) => Math.min(99, n + 1))}>
          <Plus className="size-4" />
        </button>
      </div>
      <button
        type="button"
        disabled={stock < 1}
        className="h-12 flex-1 rounded-full bg-brand-ink text-sm font-medium text-white disabled:opacity-40"
        onClick={() => {
          addToCart(code, qty);
          trackPixel("AddToCart", price == null ? {} : { value: price * qty });
          setAdded(true);
          router.push("/cart");
        }}
      >
        {stock < 1 ? "Out of stock" : added ? "Added" : "Add to cart"}
      </button>
    </div>
  );
}
