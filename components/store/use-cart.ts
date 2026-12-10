"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { cartCount, readCart, subscribeCart, type CartLine } from "@/lib/store/cart";
import type { StoreProduct } from "@/lib/server/store-catalog";

export type CartRow = { line: CartLine; product: StoreProduct | null };

/**
 * What is in the basket, matched to the shop's current prices.
 * `load` is false while a closed cart panel has no need of the price list yet.
 */
export function useCartRows(load = true) {
  const count = useSyncExternalStore(subscribeCart, cartCount, () => 0);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [products, setProducts] = useState<StoreProduct[] | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the basket lives in the browser, so it can only be read after the page has loaded
    setLines(readCart());
    return subscribeCart(() => setLines(readCart()));
  }, [count]);

  useEffect(() => {
    if (!load) return;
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
  }, [load]);

  const byCode = new Map((products ?? []).map((p) => [p.code, p]));
  const ready = products !== null;
  const rows: CartRow[] = lines.map((line) => ({ line, product: byCode.get(line.code) ?? null }));
  const total = rows.reduce((n, row) => n + (row.product ? row.product.sell_price * row.line.qty : 0), 0);
  return { count, lines, rows, total, ready };
}
