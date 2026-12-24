"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";

import { AltPrice } from "@/components/store/currency";
import { DeliveryNote } from "@/components/store/delivery-note";
import { Price } from "@/components/store/price";
import { ProductThumb } from "@/components/store/product-card";
import { QtyStepper } from "@/components/store/qty-stepper";
import { useCartRows } from "@/components/store/use-cart";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { DeliveryTerms } from "@/lib/server/store-catalog";
import { setQty, stockProblem } from "@/lib/store/cart";
import { rupees } from "@/lib/store/money";
import { cn } from "@/lib/utils";

export function CartView({ delivery }: { delivery: DeliveryTerms | null }) {
  const { count, lines, rows, total, ready, failed, retry } = useCartRows();

  if (ready && lines.length === 0) {
    return (
      <div className="store-wrap grid place-items-center py-20 text-center md:py-28">
        <span className="grid size-16 place-items-center rounded-full bg-brand-ink/5"><ShoppingBag aria-hidden className="size-7 text-brand-ink/50" /></span>
        <h1 className="mt-6 font-serif text-4xl tracking-tight md:text-5xl">Your cart is empty.</h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-brand-ink/60">Pieces you add show up here.</p>
        <Link href="/shop" className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
          Shop the range
        </Link>
      </div>
    );
  }

  return (
    <div className="store-wrap py-8 md:py-14">
      <div className="flex items-end justify-between gap-4 border-b border-brand-ink/10 pb-6">
        <h1 className="font-serif text-4xl tracking-tight md:text-5xl">Cart</h1>
        {count > 0 && <p className="pb-1 text-sm text-brand-ink/55 tabular-nums">{count === 1 ? "1 piece" : `${count} pieces`}</p>}
      </div>
      {failed && (
        <div role="alert" className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-destructive/8 px-4 py-3 text-sm text-destructive">
          <span>Could not load the prices. Check your connection.</span>
          <Button type="button" variant="outline" size="sm" onClick={retry}>Try again</Button>
        </div>
      )}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14">
        <ul className="divide-y divide-brand-ink/8">
          {rows.map(({ line, product }) => (
            <li key={line.code} className="flex gap-4 py-5 md:gap-5 md:py-6">
              {product ? (
                <Link href={`/shop/${encodeURIComponent(product.code)}`} className="shrink-0 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/25" tabIndex={-1} aria-hidden>
                  <ProductThumb product={product} className="size-24 rounded-2xl ring-1 ring-brand-ink/5 md:size-28" />
                </Link>
              ) : (
                <Skeleton className="size-24 shrink-0 rounded-2xl md:size-28" />
              )}
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {product ? (
                      <Link href={`/shop/${encodeURIComponent(product.code)}`} className="line-clamp-2 leading-snug font-medium tracking-tight hover:underline">
                        {product.name}
                      </Link>
                    ) : (
                      <p className="font-medium tracking-tight text-brand-ink/60">{ready ? "No longer in the shop" : "Loading"}</p>
                    )}
                    <p className="mt-1 text-sm tabular-nums text-brand-ink/55">{product ? <Price amount={product.sell_price} compare={product.compare_at} /> : line.code}</p>
                  </div>
                  <button type="button" aria-label="Remove" className="-mt-1.5 -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-brand-ink/40 transition-colors outline-none hover:bg-brand-ink/6 hover:text-brand-ink focus-visible:ring-3 focus-visible:ring-ring/20" onClick={() => setQty(line.code, 0)}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
                {product && stockProblem(product.stock_qty, line.qty) && <p role="alert" className="mt-1 text-sm text-destructive">{stockProblem(product.stock_qty, line.qty)}</p>}
                <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                  <QtyStepper value={line.qty} min={0} max={product?.stock_qty} onChange={(next) => setQty(line.code, next)} />
                  <p className="text-right font-medium tabular-nums">{product ? <Price amount={product.sell_price * line.qty} compare={product.compare_at != null ? product.compare_at * line.qty : null} /> : ""}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="panel mt-6 p-6 lg:sticky lg:top-28 lg:mt-8">
          <p className="eyebrow">Total</p>
          <p className="mt-2 font-serif text-4xl tracking-tight tabular-nums">{ready ? rupees(total) : "—"}</p>
          {ready && <AltPrice amount={total} className="mt-1 block text-sm text-brand-ink/50" />}
          <p className="mt-2 text-sm text-brand-ink/55">You pay the rider in cash when it arrives.</p>
          <DeliveryNote delivery={delivery} total={total} className="mt-1 text-sm text-brand-ink/55" />
          <Link href="/checkout" className={cn(buttonVariants({ variant: "brand", size: "lg" }), "mt-6 w-full")}>
            Checkout
            <ArrowRight aria-hidden className="rtl:rotate-180" />
          </Link>
          <Link href="/shop" className={cn(buttonVariants({ variant: "ghost" }), "mt-1.5 w-full")}>Keep browsing</Link>
        </aside>
      </div>
    </div>
  );
}
