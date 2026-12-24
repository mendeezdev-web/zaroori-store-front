"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ShoppingBag, Zap } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { addToCart, openCart } from "@/lib/store/cart";
import { trackPixel } from "@/lib/store/pixels";

type Item = { code: string; name: string; price: number };

/**
 * The two buttons under a product card. "Add" puts one piece in the cart without leaving the page and says so on the
 * button itself for a moment. "Buy now" puts one piece in the cart and goes straight to checkout.
 */
export function QuickAdd({ code, name, price }: Item) {
  const router = useRouter();
  const [added, setAdded] = useState(false);
  const [going, setGoing] = useState(false);
  const reset = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (reset.current) clearTimeout(reset.current); }, []);

  const add = () => {
    addToCart(code, 1);
    trackPixel("AddToCart", { value: price, codes: [code] });
    setAdded(true);
    if (reset.current) clearTimeout(reset.current);
    reset.current = setTimeout(() => setAdded(false), 1600);
    toast.success("Added to cart", { description: name, action: { label: "View", onClick: openCart } });
  };

  const buyNow = () => {
    if (going) return;
    setGoing(true);
    addToCart(code, 1);
    trackPixel("AddToCart", { value: price, codes: [code] });
    router.push("/checkout");
  };

  return (
    <div className="grid w-full grid-cols-2 gap-2">
      <Button
        type="button"
        variant="stroke"
        size="sm"
        aria-label={`Add ${name} to cart`}
        onClick={add}
        className={added ? "border-success bg-success text-white hover:bg-success hover:text-white" : undefined}
      >
        {added ? <Check aria-hidden strokeWidth={3} /> : <ShoppingBag aria-hidden />}
        {added ? "Added" : "Add"}
      </Button>
      <Button type="button" variant="brand" size="sm" aria-label={`Buy ${name} now`} onClick={buyNow} disabled={going}>
        <Zap aria-hidden className="fill-current" />
        Buy now
      </Button>
      <span role="status" className="sr-only">{added ? `${name} added to cart` : ""}</span>
    </div>
  );
}
