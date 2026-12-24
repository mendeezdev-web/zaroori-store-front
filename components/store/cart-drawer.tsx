"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ShoppingBag, Trash2 } from "lucide-react";

import { AltPrice } from "@/components/store/currency";
import { DeliveryNote } from "@/components/store/delivery-note";
import { Price } from "@/components/store/price";
import { ProductThumb } from "@/components/store/product-card";
import { QtyStepper } from "@/components/store/qty-stepper";
import { useCartRows } from "@/components/store/use-cart";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import type { DeliveryTerms } from "@/lib/server/store-catalog";
import { setQty, stockProblem, subscribeCartOpen } from "@/lib/store/cart";
import { rupees } from "@/lib/store/money";
import { cn } from "@/lib/utils";

/** The cart, sliding in from the side so a shopper can add a piece and keep browsing. */
export function CartDrawer({ delivery }: { delivery: DeliveryTerms | null }) {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const pathname = usePathname();
  const { count, rows, total, ready, failed, retry } = useCartRows(used);

  useEffect(() => subscribeCartOpen(() => { setUsed(true); setOpen(true); }), []);
  // Following a link inside the panel closes it.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the panel has to shut when the page underneath changes
  useEffect(() => setOpen(false), [pathname]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="gap-0 p-0">
        <SheetHeader className="border-b border-brand-ink/8 px-5 py-4">
          <SheetTitle className="font-serif text-xl tracking-tight">Cart</SheetTitle>
          <SheetDescription className="text-[13px] text-muted-foreground">{count === 0 ? "Nothing in it yet." : count === 1 ? "1 piece" : `${count} pieces`}</SheetDescription>
        </SheetHeader>

        {count === 0 ? (
          <div className="grid flex-1 place-items-center px-6 text-center">
            <div>
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-ink/5"><ShoppingBag className="size-6 text-brand-ink/50" aria-hidden /></span>
              <p className="mt-4 font-serif text-xl tracking-tight">Your cart is empty.</p>
              <p className="mt-1.5 text-sm text-muted-foreground">Pieces you add show up here.</p>
              <Link href="/shop" className={cn(buttonVariants({ size: "lg" }), "mt-6")} onClick={() => setOpen(false)}>Shop the range</Link>
            </div>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-brand-ink/8 overflow-y-auto overscroll-contain px-5">
              {rows.map(({ line, product }) => (
                <li key={line.code} className="flex gap-3.5 py-4">
                  {product ? <ProductThumb product={product} className="size-20 rounded-2xl" /> : <Skeleton className="size-20 rounded-2xl" />}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      {product ? (
                        <Link href={`/shop/${encodeURIComponent(product.code)}`} className="line-clamp-2 text-sm leading-snug font-medium hover:underline">{product.name}</Link>
                      ) : ready ? (
                        <p className="text-sm font-medium text-muted-foreground">No longer in the shop</p>
                      ) : (
                        <Skeleton className="h-4 w-32" />
                      )}
                      <button type="button" aria-label="Remove" className="-mt-1 -mr-1.5 grid size-8 shrink-0 place-items-center rounded-full text-brand-ink/40 transition-colors hover:bg-brand-ink/6 hover:text-brand-ink" onClick={() => setQty(line.code, 0)}>
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    {product && stockProblem(product.stock_qty, line.qty) && <p role="alert" className="mt-1 text-xs text-destructive">{stockProblem(product.stock_qty, line.qty)}</p>}
                    <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                      <QtyStepper size="sm" value={line.qty} min={0} max={product?.stock_qty} onChange={(next) => setQty(line.code, next)} />
                      {product && <Price amount={product.sell_price * line.qty} compare={product.compare_at != null ? product.compare_at * line.qty : null} className="text-sm tabular-nums" />}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-brand-ink/8 bg-white px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">Subtotal</span>
                <span className="font-serif text-2xl tracking-tight tabular-nums">{ready ? rupees(total) : "—"}</span>
              </div>
              {ready && <AltPrice amount={total} className="block text-right text-xs text-muted-foreground" />}
              <DeliveryNote delivery={delivery} total={total} className="mt-1 text-xs text-muted-foreground" />
              {failed && (
                <div role="alert" className="mt-2 flex items-center justify-between gap-3 text-xs text-destructive">
                  <span>Could not load the prices.</span>
                  <Button type="button" variant="outline" size="sm" onClick={retry}>Try again</Button>
                </div>
              )}
              <Link href="/checkout" className={cn(buttonVariants({ variant: "brand", size: "lg" }), "mt-4 w-full")}>Checkout</Link>
              <Link href="/cart" className={cn(buttonVariants({ variant: "ghost" }), "mt-1.5 w-full")}>View cart</Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
