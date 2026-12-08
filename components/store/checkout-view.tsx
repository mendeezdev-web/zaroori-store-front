"use client";

import Link from "next/link";
import { useEffect, useState, type InputHTMLAttributes } from "react";

import { clearCart, readCart, readNote, type CartLine } from "@/lib/store/cart";
import { Price } from "@/components/store/price";
import { rupees } from "@/lib/store/money";
import type { StoreProduct } from "@/lib/server/store-catalog";

const METHODS = [
  { id: "jazzcash", label: "JazzCash", note: "Wallet or account" },
  { id: "easypaisa", label: "EasyPaisa", note: "Wallet or account" },
  { id: "card", label: "Card", note: "Visa or Mastercard" },
  { id: "cod", label: "Cash on delivery", note: "Pay the rider" },
] as const;

export function CheckoutView() {
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("jazzcash");
  const [lines, setLines] = useState<Array<{ line: CartLine; product: StoreProduct | null }>>([]);
  const [note, setNote] = useState("");
  const [empty, setEmpty] = useState(false);
  const [placed, setPlaced] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const cart = readCart();
    setNote(readNote());
    if (cart.length === 0) {
      setEmpty(true);
      return;
    }
    fetch("/api/store/products")
      .then((r) => r.json())
      .then((body: { products?: StoreProduct[] }) => {
        const byCode = new Map((body.products ?? []).map((p) => [p.code, p]));
        setLines(cart.map((line) => ({ line, product: byCode.get(line.code) ?? null })));
      })
      .catch(() => setLines(cart.map((line) => ({ line, product: null }))));
  }, []);

  const total = lines.reduce((n, row) => n + (row.product ? row.product.sell_price * row.line.qty : 0), 0);

  if (placed) {
    return (
      <div className="store-wrap py-20">
        <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Order placed</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight">{placed}</h1>
        <p className="mt-4 max-w-md text-brand-ink/65">
          {method === "cod"
            ? "The team can see this order. Stock for these pieces has been taken off the shelf. Pay the rider in cash when it arrives."
            : "The team can see this order. Stock for these pieces has been taken off the shelf. We pack after the payment is confirmed."}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/order?number=${encodeURIComponent(placed)}`} className="inline-flex h-12 items-center rounded-full bg-brand-ink px-6 text-sm font-medium text-white">
            Check this order
          </Link>
          <Link href="/shop" className="inline-flex h-12 items-center rounded-full border border-brand-ink/15 px-6 text-sm font-medium">
            Keep browsing
          </Link>
        </div>
      </div>
    );
  }

  if (empty) {
    return (
      <div className="store-wrap py-20">
        <h1 className="font-serif text-5xl tracking-tight">Nothing to check out.</h1>
        <Link href="/shop" className="mt-8 inline-flex h-12 items-center rounded-full bg-brand-ink px-6 text-sm font-medium text-white">
          Shop the range
        </Link>
      </div>
    );
  }

  return (
    <div className="store-wrap grid gap-12 py-10 md:grid-cols-[minmax(0,42rem)_320px] md:py-14">
      <form
        className="flex flex-col gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const items = lines.filter((row) => row.product).map((row) => ({ code: row.line.code, qty: row.line.qty }));
          setPending(true);
          setError(null);
          void fetch("/api/store/orders", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              name: data.get("name"),
              phone: data.get("phone"),
              address: data.get("address"),
              note,
              method,
              items,
            }),
          })
            .then(async (res) => {
              const body = (await res.json()) as { number?: string; error?: string };
              if (!res.ok || !body.number) throw new Error(body.error || "Could not place the order");
              clearCart();
              setPlaced(body.number);
            })
            .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not place the order"))
            .finally(() => setPending(false));
        }}
      >
        <div>
          <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Checkout</p>
          <h1 className="mt-2 font-serif text-5xl tracking-tight">Where should it go?</h1>
        </div>
        <div className="grid gap-4">
          <Field label="Name" name="name" autoComplete="name" />
          <Field label="Phone" name="phone" autoComplete="tel" inputMode="tel" />
          <label className="grid gap-2 text-sm font-medium">
            Address
            <textarea name="address" required rows={3} autoComplete="street-address" className="rounded-2xl border border-brand-ink/10 bg-white px-4 py-3 font-normal outline-none focus:border-brand-ink" />
          </label>
        </div>
        <fieldset className="grid gap-3">
          <legend className="text-sm font-medium">Pay with</legend>
          {METHODS.map((item) => (
            <label key={item.id} className={`flex cursor-pointer items-center justify-between rounded-2xl border bg-white px-4 py-3 ${method === item.id ? "border-brand-ink" : "border-brand-ink/10"}`}>
              <span>
                <span className="block text-sm font-medium">{item.label}</span>
                <span className="block text-xs text-brand-ink/50">{item.note}</span>
              </span>
              <input type="radio" name="method" value={item.id} checked={method === item.id} onChange={() => setMethod(item.id)} className="size-4 accent-brand-ink" />
            </label>
          ))}
        </fieldset>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <button type="submit" disabled={pending || lines.length === 0} className="h-12 rounded-full bg-brand-yellow text-sm font-semibold text-brand-ink disabled:opacity-60">
          {pending ? "Placing…" : `Place order · ${rupees(total)}`}
        </button>
        <p className="text-sm leading-relaxed text-brand-ink/55">The order is saved for the team. The payment method is recorded. Stock comes off the product until the order is cancelled.</p>
      </form>
      <aside className="h-fit rounded-[1.25rem] bg-white p-6">
        <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Your order</p>
        <ul className="mt-4 grid gap-3 text-sm">
          {lines.map(({ line, product }) => (
            <li key={line.code} className="flex justify-between gap-3">
              <span>{product?.name ?? line.code} × {line.qty}</span>
              <span className="tabular-nums">{product ? <Price amount={product.sell_price * line.qty} compare={product.compare_at != null ? product.compare_at * line.qty : null} /> : ""}</span>
            </li>
          ))}
        </ul>
        {note && <p className="mt-4 text-sm leading-relaxed text-brand-ink/60">Note: {note}</p>}
        <p className="mt-4 font-serif text-4xl tracking-tight">{rupees(total)}</p>
        <Link href="/cart" className="mt-4 inline-block text-sm underline decoration-brand-yellow decoration-2 underline-offset-4">
          Edit cart
        </Link>
      </aside>
    </div>
  );
}

function Field({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <input required {...props} className="h-12 rounded-full border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink" />
    </label>
  );
}
