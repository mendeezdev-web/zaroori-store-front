"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type InputHTMLAttributes } from "react";

import { clearCart, readCart, readNote, type CartLine } from "@/lib/store/cart";
import { Price } from "@/components/store/price";
import { arrivedFrom, campaign } from "@/components/store/visit-beacon";
import { accountInfo, type SavedAddress } from "@/lib/store/account-client";
import { AltPrice } from "@/components/store/currency";
import { rupees } from "@/lib/store/money";
import { trackPixel } from "@/lib/store/pixels";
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
  const [placed, setPlaced] = useState<{ number: string; total: number | null; due: number | null; giftApplied: number; giftError: string | null; instructions: string | null; repeatDays: number | null } | null>(null);
  const [repeat, setRepeat] = useState("0");
  const [giftInput, setGiftInput] = useState("");
  const [gift, setGift] = useState<{ code: string; balance: number } | null>(null);
  const [giftError, setGiftError] = useState<string | null>(null);
  const [giftPending, setGiftPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const [city, setCity] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  // False once the server says pricing is not set up, so the form goes back to product prices only.
  const [canQuote, setCanQuote] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);
  const [saved, setSaved] = useState<SavedAddress[]>([]);

  /** Writes into a checkout field. With onlyIfEmpty, what the customer already typed is left alone. */
  const fill = (name: string, value: string, onlyIfEmpty = false) => {
    const field = formRef.current?.elements.namedItem(name);
    if ((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && (!onlyIfEmpty || !field.value)) field.value = value;
  };
  const applyAddress = (address: SavedAddress) => {
    fill("name", address.name);
    fill("phone", address.phone);
    fill("address", address.address);
    if (address.city) setCity(address.city);
  };

  // A signed-in customer gets their details filled in.
  useEffect(() => {
    let live = true;
    void accountInfo().then((info) => {
      if (!live || !info.account) return;
      fill("name", info.account.name, true);
      fill("phone", info.account.phone, true);
      if (info.account.email) fill("email", info.account.email, true);
      setSaved(info.addresses ?? []);
    });
    return () => { live = false; };
  }, []);
  const latest = useRef(0);

  useEffect(() => {
    const cart = readCart();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the basket and note live in the browser, so they can only be read after the page has loaded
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
      body: JSON.stringify({ id, name: data.get("name") ?? "", phone, address: data.get("address") ?? "", email: data.get("email") ?? "", items }),
      keepalive: true,
    }).catch(() => undefined);
  };

  const checkGift = () => {
    const wanted = giftInput.trim();
    setGiftError(null);
    setGift(null);
    if (!wanted) return;
    setGiftPending(true);
    fetch("/api/store/gift-card", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: wanted }) })
      .then(async (res) => {
        const body = (await res.json()) as { code?: string; balance?: number; error?: string };
        if (!res.ok || !body.code) throw new Error(body.error || "Could not check that gift card.");
        setGift({ code: body.code, balance: Number(body.balance) });
      })
      .catch((err: unknown) => setGiftError(err instanceof Error ? err.message : "Could not check that gift card."))
      .finally(() => setGiftPending(false));
  };

  const methods = quote?.methods?.length ? METHODS.filter((item) => quote.methods.includes(item.id)) : METHODS;
  const total = quote ? quote.total : productTotal;
  const giftPays = gift ? Math.min(gift.balance, total) : 0;
  const toPay = total - giftPays;

  if (placed) {
    return (
      <div className="store-wrap py-20">
        <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Order placed</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight">{placed.number}</h1>
        {placed.total != null && <p className="mt-3 text-lg">Total {rupees(placed.total)}</p>}
        {placed.giftApplied > 0 && (
          <p className="mt-1 text-brand-ink/65">
            Your gift card paid {rupees(placed.giftApplied)}. {placed.due != null && placed.due > 0 ? `${rupees(placed.due)} is left to pay.` : "Nothing is left to pay."}
          </p>
        )}
        {placed.giftError && <p role="alert" className="mt-3 max-w-md text-sm text-destructive">{placed.giftError}</p>}
        {placed.repeatDays != null && (
          <p className="mt-3 max-w-md text-sm text-brand-ink/65">
            We will place this order again every {placed.repeatDays === 7 ? "week" : placed.repeatDays === 14 ? "2 weeks" : "month"}, cash on delivery, at that day&apos;s prices. You can pause or stop it any time from the Track order page.
          </p>
        )}
        <p className="mt-4 max-w-md text-brand-ink/65">
          {placed.due === 0
            ? "The team can see this order. Stock for these pieces has been taken off the shelf. It is paid, so we will pack it next."
            : method === "cod"
              ? "The team can see this order. Stock for these pieces has been taken off the shelf. Pay the rider in cash when it arrives."
              : "The team can see this order. Stock for these pieces has been taken off the shelf. We pack after the payment is confirmed."}
        </p>
        {placed.instructions && placed.due !== 0 && (
          <div className="mt-6 max-w-md rounded-2xl bg-white p-5 ring-1 ring-brand-ink/10">
            <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">How to pay</p>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">{placed.instructions}</p>
            {method !== "cod" && <p className="mt-3 text-sm text-brand-ink/65">After paying, open “Check this order” and enter the transaction number so we can match your payment.</p>}
          </div>
        )}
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
              email: data.get("email") ?? "",
              gift: gift?.code ?? "",
              referrer: arrivedFrom(),
              utm: campaign(),
              repeat: method === "cod" ? Number(repeat) : 0,
            }),
          })
            .then(async (res) => {
              const body = (await res.json()) as { number?: string; total?: number; error?: string; due?: number; gift_applied?: number; gift_error?: string | null; instructions?: string | null; repeat_days?: number | null };
              if (!res.ok || !body.number) throw new Error(body.error || "Could not place the order");
              clearCart();
              try {
                sessionStorage.removeItem(CHECKOUT_KEY);
              } catch {
                // Private browsing. Nothing was kept.
              }
              trackPixel("Purchase", { value: body.total == null ? undefined : Number(body.total), id: body.number });
              setPlaced({
                number: body.number,
                total: body.total == null ? null : Number(body.total),
                due: body.due == null ? null : Number(body.due),
                giftApplied: Number(body.gift_applied ?? 0),
                giftError: body.gift_error ?? null,
                instructions: body.instructions ?? null,
                repeatDays: body.repeat_days ?? null,
              });
            })
            .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not place the order"))
            .finally(() => setPending(false));
        }}
      >
        <div>
          <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Checkout</p>
          <h1 className="mt-2 font-serif text-5xl tracking-tight">Where should it go?</h1>
        </div>
        {saved.length > 0 && (
          <div>
            <p className="text-sm font-medium">Your saved addresses</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {saved.map((address) => (
                <button key={address.id} type="button" className="h-10 rounded-full border border-brand-ink/15 bg-white px-4 text-sm" onClick={() => applyAddress(address)}>
                  {address.label}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="grid gap-4">
          <Field label="Name" name="name" autoComplete="name" />
          <Field label="Phone" name="phone" autoComplete="tel" inputMode="tel" onBlur={saveCheckout} />
          <label className="grid gap-2 text-sm font-medium">
            <span>Email <span className="font-normal text-brand-ink/50">(optional, for order updates)</span></span>
            <input name="email" type="email" autoComplete="email" maxLength={120} onBlur={saveCheckout} className="h-12 rounded-full border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink" />
          </label>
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
        {method === "cod" && (
          <label className="grid gap-2 text-sm font-medium">
            Send this again
            <select value={repeat} onChange={(e) => setRepeat(e.target.value)} className="h-12 rounded-2xl border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink">
              <option value="0">Just this once</option>
              <option value="7">Every week</option>
              <option value="14">Every 2 weeks</option>
              <option value="30">Every month</option>
            </select>
            <span className="text-xs font-normal text-brand-ink/50">For things you buy regularly. Each repeat is a new cash-on-delivery order; you can pause or stop it any time from the Track order page.</span>
          </label>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <button type="submit" disabled={pending || items.length === 0} className="h-12 rounded-full bg-brand-yellow text-sm font-semibold text-brand-ink disabled:opacity-60">
          {pending ? "Placing…" : `Place order · ${rupees(toPay)}`}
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

        {canQuote && (
          <div className="mt-4">
            <label htmlFor="gift-card" className="text-sm font-medium">Gift card</label>
            <div className="mt-2 flex gap-2">
              <input
                id="gift-card"
                value={giftInput}
                maxLength={40}
                autoComplete="off"
                autoCapitalize="characters"
                onChange={(e) => setGiftInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    checkGift();
                  }
                }}
                className="h-10 min-w-0 flex-1 rounded-full border border-brand-ink/10 bg-brand-paper px-4 text-sm uppercase outline-none focus:border-brand-ink"
              />
              <button type="button" disabled={giftPending} className="h-10 rounded-full border border-brand-ink/15 px-4 text-sm font-medium disabled:opacity-60" onClick={checkGift}>
                {giftPending ? "Checking…" : "Apply"}
              </button>
            </div>
            {giftError && <p role="alert" className="mt-2 text-sm text-destructive">{giftError}</p>}
            {gift && (
              <p role="status" className="mt-2 text-sm text-brand-ink/70">
                {rupees(gift.balance)} on this card.{" "}
                <button type="button" className="underline underline-offset-2" onClick={() => { setGift(null); setGiftInput(""); }}>Remove</button>
              </p>
            )}
          </div>
        )}

        {quote && (
          <dl className="mt-5 grid gap-2 border-t border-brand-ink/10 pt-4 text-sm">
            <Row label="Subtotal" value={rupees(quote.subtotal)} />
            {quote.discount > 0 && <Row label={quote.discount_code ?? quote.discount_title ?? "Discount"} value={`− ${rupees(quote.discount)}`} />}
            <Row label="Delivery" value={quote.shipping > 0 ? rupees(quote.shipping) : "Free"} />
            {quote.tax > 0 && <Row label={quote.tax_included ? `Includes tax (${quote.tax_percent}%)` : `Tax (${quote.tax_percent}%)`} value={rupees(quote.tax)} />}
            {giftPays > 0 && <Row label="Gift card" value={`− ${rupees(giftPays)}`} />}
          </dl>
        )}
        <p className="mt-4 font-serif text-4xl tracking-tight">{rupees(toPay)}</p>
        <AltPrice amount={toPay} className="mt-1 block text-sm text-brand-ink/50" />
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
