"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Minus, Plus } from "lucide-react";

import { cartCount, readCart, setQty, subscribeCart, type CartLine } from "@/lib/store/cart";
import { Price } from "@/components/store/price";
import { AltPrice } from "@/components/store/currency";
import { rupees } from "@/lib/store/money";
import type { StoreProduct } from "@/lib/server/store-catalog";

export function CartView() {
  const count = useSyncExternalStore(subscribeCart, cartCount, () => 0);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [products, setProducts] = useState<StoreProduct[] | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the basket lives in the browser, so it can only be read after the page has loaded
    setLines(readCart());
    return subscribeCart(() => setLines(readCart()));
  }, [count]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/store/products")
      .then((r) => r.json())
      .then((body: { products?: StoreProduct[] }) => {
        if (!cancelled) setProducts(body.products ?? []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const byCode = new Map((products ?? []).map((p) => [p.code, p]));
  const ready = products !== null;
  const rows = lines.map((line) => ({ line, product: byCode.get(line.code) ?? null }));
  const total = rows.reduce((n, row) => n + (row.product ? row.product.sell_price * row.line.qty : 0), 0);

  if (ready && lines.length === 0) {
    return (
      <div className="store-wrap py-20">
        <h1 className="font-serif text-5xl tracking-tight">Your cart is empty.</h1>
        <Link href="/shop" className="mt-8 inline-flex h-12 items-center rounded-full bg-brand-ink px-6 text-sm font-medium text-white">
          Shop the range
        </Link>
      </div>
    );
  }

  return (
    <div className="store-wrap grid gap-12 py-10 md:grid-cols-[minmax(0,42rem)_320px] md:py-14">
      <div>
        <h1 className="font-serif text-5xl tracking-tight">Cart</h1>
        <ul className="mt-8 divide-y divide-brand-ink/10">
          {rows.map(({ line, product }) => (
            <li key={line.code} className="flex items-center gap-4 py-5">
              <div className="min-w-0 flex-1">
                {product ? (
                  <Link href={`/shop/${encodeURIComponent(product.code)}`} className="font-medium tracking-tight hover:underline">
                    {product.name}
                  </Link>
                ) : (
                  <p className="font-medium tracking-tight">{ready ? "No longer in the shop" : "Loading"}</p>
                )}
                <p className="mt-1 text-sm tabular-nums text-brand-ink/55">{product ? <Price amount={product.sell_price} compare={product.compare_at} /> : line.code}</p>
              </div>
              <div className="flex h-10 items-center rounded-full border border-brand-ink/15 bg-white">
                <button type="button" aria-label="Fewer" className="grid size-10 place-items-center" onClick={() => setQty(line.code, line.qty - 1)}>
                  <Minus className="size-3.5" />
                </button>
                <span className="w-6 text-center text-sm tabular-nums">{line.qty}</span>
                <button type="button" aria-label="More" className="grid size-10 place-items-center" onClick={() => setQty(line.code, line.qty + 1)}>
                  <Plus className="size-3.5" />
                </button>
              </div>
              <p className="w-28 text-right text-sm tabular-nums">{product ? <Price amount={product.sell_price * line.qty} compare={product.compare_at != null ? product.compare_at * line.qty : null} /> : ""}</p>
            </li>
          ))}
        </ul>
      </div>
      <aside className="h-fit rounded-[1.25rem] bg-white p-6">
        <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Total</p>
        <p className="mt-2 font-serif text-4xl tracking-tight">{ready ? rupees(total) : "—"}</p>
        {ready && <AltPrice amount={total} className="mt-1 block text-sm text-brand-ink/50" />}
        <p className="mt-2 text-sm text-brand-ink/50">You pay before we pack it.</p>
        <Link href="/checkout" className="mt-6 flex h-12 items-center justify-center rounded-full bg-brand-yellow text-sm font-semibold text-brand-ink">
          Checkout
        </Link>
      </aside>
    </div>
  );
}
