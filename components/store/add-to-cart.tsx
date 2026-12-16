"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

import { QtyStepper } from "@/components/store/qty-stepper";
import { Button } from "@/components/ui/button";
import { addToCart, openCart } from "@/lib/store/cart";
import { rupees } from "@/lib/store/money";
import { trackPixel } from "@/lib/store/pixels";

export function AddToCart({ code, stock, price }: { code: string; stock: number; price?: number }) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <div className="mt-7 flex gap-3">
      <QtyStepper size="lg" value={qty} onChange={setQty} className="border-[1.5px] border-brand-ink" />
      <Button
        type="button"
        size="lg"
        variant="brand"
        disabled={stock < 1}
        className="h-[3.1rem] flex-1 text-base font-extrabold"
        onClick={() => {
          addToCart(code, qty);
          trackPixel("AddToCart", price == null ? {} : { value: price * qty });
          setAdded(true);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => setAdded(false), 2500);
          openCart();
        }}
      >
        {stock >= 1 && added && <Check aria-hidden />}
        <span>{stock < 1 ? "Out of stock" : added ? "Added" : price == null ? "Add to cart" : `Add to cart · ${rupees(price * qty)}`}</span>
      </Button>
    </div>
  );
}
