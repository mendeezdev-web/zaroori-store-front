"use client";

import { useCartRows } from "@/components/store/use-cart";
import { openCart } from "@/lib/store/cart";
import { rupees } from "@/lib/store/money";

/** Above the shop's list: what is in the cart and how much more makes delivery free. Shows nothing while the cart is empty. */
export function FreeDeliveryBar({ freeOver }: { freeOver: number }) {
  const { count, total, ready } = useCartRows();
  if (count === 0 || !ready || total <= 0) return null;
  const left = Math.max(0, freeOver - total);
  return (
    <div className="mist mt-6 flex items-center gap-4 rounded-2xl border-[1.5px] border-brand-ink px-4 py-3.5 md:px-5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-extrabold">
          {rupees(total)} in cart · {left > 0 ? `${rupees(left)} more for free delivery` : "delivery is free"}
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-ink/10" role="progressbar" aria-label="Towards free delivery" aria-valuemin={0} aria-valuemax={freeOver} aria-valuenow={Math.min(total, freeOver)}>
          <div className="h-full rounded-full bg-brand-ink transition-[width] duration-500" style={{ width: `${Math.min(100, (total / freeOver) * 100)}%` }} />
        </div>
      </div>
      <button type="button" onClick={openCart} className="inline-flex h-10 shrink-0 items-center rounded-full bg-brand-ink px-4.5 text-sm font-bold text-white transition-colors outline-none hover:bg-brand-ink/85 focus-visible:ring-3 focus-visible:ring-ring/25">
        View cart
      </button>
    </div>
  );
}
