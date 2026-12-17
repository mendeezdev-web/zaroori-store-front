"use client";

import { useCartRows } from "@/components/store/use-cart";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress, ProgressLabel } from "@/components/ui/progress";
import { openCart } from "@/lib/store/cart";
import { rupees } from "@/lib/store/money";

/** Above the shop's list: what is in the cart and how much more makes delivery free. Shows nothing while the cart is empty. */
export function FreeDeliveryBar({ freeOver }: { freeOver: number }) {
  const { count, total, ready } = useCartRows();
  if (count === 0 || !ready || total <= 0) return null;
  const left = Math.max(0, freeOver - total);
  return (
    <Card className="mt-6 flex items-center gap-4 rounded-2xl bg-(--color-brand-mist) px-4 py-3.5 ring-[1.5px] ring-brand-ink md:px-5">
      <Progress value={Math.min(total, freeOver)} max={freeOver} className="min-w-0 flex-1 gap-2">
        <ProgressLabel className="font-extrabold">
          {rupees(total)} in cart · {left > 0 ? `${rupees(left)} more for free delivery` : "delivery is free"}
        </ProgressLabel>
      </Progress>
      <Button type="button" className="font-bold" onClick={openCart}>
        View cart
      </Button>
    </Card>
  );
}
