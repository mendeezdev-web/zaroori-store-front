"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ShoppingBag } from "lucide-react";

import { QtyStepper } from "@/components/store/qty-stepper";
import { Button } from "@/components/ui/button";
import { addToCart, openCart } from "@/lib/store/cart";
import { trackPixel } from "@/lib/store/pixels";

export function AddToCart({ code, stock, price }: { code: string; stock: number; price?: number }) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <div className="mt-8 flex gap-3">
      <QtyStepper size="lg" value={qty} onChange={setQty} />
      <Button
        type="button"
        size="lg"
        disabled={stock < 1}
        className="h-12 flex-1"
        onClick={() => {
          addToCart(code, qty);
          trackPixel("AddToCart", price == null ? {} : { value: price * qty });
          setAdded(true);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => setAdded(false), 2500);
          openCart();
        }}
      >
        {stock >= 1 && (added ? <Check aria-hidden /> : <ShoppingBag aria-hidden />)}
        <span>{stock < 1 ? "Out of stock" : added ? "Added" : "Add to cart"}</span>
      </Button>
    </div>
  );
}
