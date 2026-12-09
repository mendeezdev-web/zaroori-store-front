"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type InputHTMLAttributes } from "react";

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
type MethodId = (typeof METHODS)[number]["id"];

type Quote = {
  subtotal: number;
  discount: number;
  discount_title: string | null;
  discount_code: string | null;
  free_shipping: boolean;
  code_error: string | null;
  shipping: number;
  tax: number;
  tax_included: boolean;
  tax_percent: number;
  total: number;
  methods: string[];
  cities: string[];
};

const CHECKOUT_KEY = "zaroori-checkout";

/** One id per started checkout, so the team sees a single unfinished checkout however often the form is saved. */
function checkoutId(): string | undefined {
  try {
    let id = sessionStorage.getItem(CHECKOUT_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(CHECKOUT_KEY, id);
    }
    return id;
  } catch {
    return undefined;
  }
}

export function CheckoutView() {
  const [method, setMethod] = useState<MethodId>("jazzcash");
  const [lines, setLines] = useState<Array<{ line: CartLine; product: StoreProduct | null }>>([]);
  const [note, setNote] = useState("");
  const [empty, setEmpty] = useState(false);
  const [placed, setPlaced] = useState<{ number: string; total: number | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const [city, setCity] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  // False once the server says pricing is not set up, so the form goes back to product prices only.
  const [canQuote, setCanQuote] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);
  const latest = useRef(0);

  useEffect(() => {
    const cart = readCart();
    setNote(readNote());
    if (cart.length === 0) {
      setEmpty(true);
      return;
    }
    fetch("/api/store/products?limit=1000")
      .then((r) => r.json())
      .then((body: { products?: StoreProduct[] }) => {
        const byCode = new Map((body.products ?? []).map((p) => [p.code, p]));
        setLines(cart.map((line) => ({ line, product: byCode.get(line.code) ?? null })));
      })
      .catch(() => setLines(cart.map((line) => ({ line, product: null }))));
  }, []);

  const items = lines.filter((row) => row.product).map((row) => ({ code: row.line.code, qty: row.line.qty }));
  const itemsKey = JSON.stringify(items);
  const productTotal = lines.reduce((n, row) => n + (row.product ? row.product.sell_price * row.line.qty : 0), 0);

  const refreshQuote = useCallback(
    (wantedCity: string, wantedCode: string) => {
      const cart = JSON.parse(itemsKey) as typeof items;
      if (cart.length === 0 || !canQuote) return;
      const run = ++latest.current;
      const phone = String(new FormData(formRef.current ?? undefined).get("phone") ?? "");
      fetch("/api/store/quote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ items: cart, city: wantedCity, code: wantedCode, phone }),
      })
        .then(async (res) => {
          const body = (await res.json()) as Quote & { unavailable?: boolean; error?: string };
          if (run !== latest.current) return;
          if (body.unavailable) setCanQuote(false);
          else if (res.ok) {
            setQuote(body);
            if (body.methods?.length) setMethod((current) => (body.methods.includes(current) ? current : (body.methods[0] as MethodId)));
          }
        })
        .catch(() => undefined);
    },
    [itemsKey, canQuote],
  );

  useEffect(() => {
    const timer = setTimeout(() => refreshQuote(city, code), 350);
    return () => clearTimeout(timer);
  }, [refreshQuote, city, code]);

  const saveCheckout = () => {
    const data = new FormData(formRef.current ?? undefined);
    const phone = String(data.get("phone") ?? "").trim();
    const id = checkoutId();
    if (!id || items.length === 0 || phone.replace(/[^0-9]/g, "").length < 10) return;
    void fetch("/api/store/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, name: data.get("name") ?? "", phone, address: data.get("address") ?? "", items }),
      keepalive: true,
    }).catch(() => undefined);
  };

  const methods = quote?.methods?.length ? METHODS.filter((item) => quote.methods.includes(item.id)) : METHODS;
  const total = quote ? quote.total : productTotal;

  if (placed) {
    return (
      <div className="store-wrap py-20">
        <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Order placed</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight">{placed.number}</h1>
        {placed.total != null && <p className="mt-3 text-lg">Total {rupees(placed.total)}</p>}
        <p className="mt-4 max-w-md text-brand-ink/65">
          {method === "cod"
            ? "The team can see this order. Stock for these pieces has been taken off the shelf. Pay the rider in cash when it arrives."
            : "The team can see this order. Stock for these pieces has been taken off the shelf. We pack after the payment is confirmed."}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/order?number=${encodeURIComponent(placed.number)}`} className="inline-flex h-12 items-center rounded-full bg-brand-ink px-6 text-sm font-medium text-white">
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
        ref={formRef}
        className="flex flex-col gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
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
              city: canQuote ? city : "",
              code: canQuote ? code : "",
              checkout: checkoutId(),
            }),
          })
            .then(async (res) => {
              const body = (await res.json()) as { number?: string; total?: number; error?: string };
              if (!res.ok || !body.number) throw new Error(body.error || "Could not place the order");
              clearCart();
              try {
                sessionStorage.removeItem(CHECKOUT_KEY);
              } catch {
                // Private browsing. Nothing was kept.
              }
              setPlaced({ number: body.number, total: body.total == null ? null : Number(body.total) });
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
          <Field label="Phone" name="phone" autoComplete="tel" inputMode="tel" onBlur={saveCheckout} />
          {canQuote && (
            <label className="grid gap-2 text-sm font-medium">
              City
              <input
                name="city"
                required
                list="checkout-cities"
                autoComplete="address-level2"
                maxLength={60}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-12 rounded-full border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink"
              />
              <datalist id="checkout-cities">
                {(quote?.cities ?? []).map((name) => <option key={name} value={name} />)}
              </datalist>
            </label>
          )}
          <label className="grid gap-2 text-sm font-medium">
            Address
            <textarea name="address" required rows={3} autoComplete="street-address" onBlur={saveCheckout} className="rounded-2xl border border-brand-ink/10 bg-white px-4 py-3 font-normal outline-none focus:border-brand-ink" />
          </label>
        </div>
        <fieldset className="grid gap-3">
          <legend className="text-sm font-medium">Pay with</legend>
          {methods.map((item) => (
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
        <button type="submit" disabled={pending || items.length === 0} className="h-12 rounded-full bg-brand-yellow text-sm font-semibold text-brand-ink disabled:opacity-60">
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

        {canQuote && (
          <div className="mt-5 border-t border-brand-ink/10 pt-4">
            <label htmlFor="discount-code" className="text-sm font-medium">Discount code</label>
            <div className="mt-2 flex gap-2">
              <input
                id="discount-code"
                value={codeInput}
                maxLength={40}
                autoComplete="off"
                autoCapitalize="characters"
                onChange={(e) => setCodeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setCode(codeInput.trim());
                  }
                }}
                className="h-10 min-w-0 flex-1 rounded-full border border-brand-ink/10 bg-brand-paper px-4 text-sm uppercase outline-none focus:border-brand-ink"
              />
              <button type="button" className="h-10 rounded-full border border-brand-ink/15 px-4 text-sm font-medium" onClick={() => setCode(codeInput.trim())}>
                Apply
              </button>
            </div>
            {code && quote?.code_error && <p role="alert" className="mt-2 text-sm text-destructive">{quote.code_error}</p>}
          </div>
        )}

        {quote && (
          <dl className="mt-5 grid gap-2 border-t border-brand-ink/10 pt-4 text-sm">
            <Row label="Subtotal" value={rupees(quote.subtotal)} />
            {quote.discount > 0 && <Row label={quote.discount_code ?? quote.discount_title ?? "Discount"} value={`− ${rupees(quote.discount)}`} />}
            <Row label="Delivery" value={quote.shipping > 0 ? rupees(quote.shipping) : "Free"} />
            {quote.tax > 0 && <Row label={quote.tax_included ? `Includes tax (${quote.tax_percent}%)` : `Tax (${quote.tax_percent}%)`} value={rupees(quote.tax)} />}
          </dl>
        )}
        <p className="mt-4 font-serif text-4xl tracking-tight">{rupees(total)}</p>
        <Link href="/cart" className="mt-4 inline-block text-sm underline decoration-brand-yellow decoration-2 underline-offset-4">
          Edit cart
        </Link>
      </aside>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-brand-ink/60">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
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
