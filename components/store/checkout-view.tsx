"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Banknote, Check, ChevronDown, MapPin, ShoppingBag, type LucideIcon } from "lucide-react";

import { clearCart, readCart, readNote, type CartLine } from "@/lib/store/cart";
import { Price } from "@/components/store/price";
import { arrivedFrom, campaign } from "@/components/store/visit-beacon";
import { accountInfo, type SavedAddress } from "@/lib/store/account-client";
import { AltPrice } from "@/components/store/currency";
import { rupees } from "@/lib/store/money";
import { trackPixel } from "@/lib/store/pixels";
import { isOffline, queueOrder } from "@/lib/store/offline-orders";
import type { StoreProduct } from "@/lib/server/store-catalog";
import { Button, buttonVariants } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { ProductThumb } from "@/components/store/product-card";
import { cn } from "@/lib/utils";

const METHODS = [
  // Cash on delivery is the only way to pay. Add a line here, and in the orders route, to offer another.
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

const METHOD_ICON: Record<MethodId, LucideIcon> = { cod: Banknote };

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
  const [method, setMethod] = useState<MethodId>("cod");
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
  const [queued, setQueued] = useState(false);

  const [city, setCity] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  // False once the server says pricing is not set up, so the form goes back to product prices only.
  const [canQuote, setCanQuote] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);
  const [saved, setSaved] = useState<SavedAddress[]>([]);
  // Only for the look: on a phone the list of pieces folds away under the summary heading.
  const [showLines, setShowLines] = useState(false);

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

  // Whatever a store saved earlier, cash on delivery is what is offered.
  const methods = METHODS;
  const total = quote ? quote.total : productTotal;
  const giftPays = gift ? Math.min(gift.balance, total) : 0;
  const toPay = total - giftPays;

  if (queued) {
    return (
      <div className="store-wrap py-10 md:py-16">
        <div className="panel mx-auto max-w-2xl p-6 sm:p-10">
          <span className="grid size-12 place-items-center rounded-full bg-success/10 text-success">
            <Check className="size-6" aria-hidden />
          </span>
          <p className="eyebrow mt-6">Order saved</p>
          <h1 className="mt-2 font-serif text-3xl tracking-tight sm:text-4xl">You are offline</h1>
          <p className="mt-4 leading-relaxed text-brand-ink/65">Your order is saved on this phone. It is sent automatically the moment you are back online. Keep the app or this site open once you have a connection.</p>
          <Link href="/shop" className={cn(buttonVariants({ variant: "brand", size: "lg" }), "mt-6")}>Keep shopping</Link>
        </div>
      </div>
    );
  }

  if (placed) {
    return (
      <div className="store-wrap py-10 md:py-16">
        <div className="panel mx-auto max-w-2xl p-6 sm:p-10">
          <span className="grid size-12 place-items-center rounded-full bg-success/10 text-success">
            <Check className="size-6" aria-hidden />
          </span>
          <p className="eyebrow mt-6">Order placed</p>
          <h1 className="mt-2 font-serif text-4xl tracking-tight break-words sm:text-5xl">{placed.number}</h1>
          {placed.total != null && <p className="mt-3 text-lg tabular-nums">Total {rupees(placed.total)}</p>}
          {placed.giftApplied > 0 && (
            <p className="mt-1 text-brand-ink/65">
              Your gift card paid {rupees(placed.giftApplied)}. {placed.due != null && placed.due > 0 ? `${rupees(placed.due)} is left to pay.` : "Nothing is left to pay."}
            </p>
          )}
          {placed.giftError && <p role="alert" className="mt-4 rounded-xl bg-destructive/8 px-4 py-3 text-sm text-destructive">{placed.giftError}</p>}
          {placed.repeatDays != null && (
            <p className="mt-4 text-sm leading-relaxed text-brand-ink/65">
              We will place this order again every {placed.repeatDays === 7 ? "week" : placed.repeatDays === 14 ? "2 weeks" : "month"}, cash on delivery, at that day&apos;s prices. You can pause or stop it any time from the Track order page.
            </p>
          )}
          <p className="mt-4 leading-relaxed text-brand-ink/65">
            {placed.due === 0
              ? "The team can see this order. Stock for these pieces has been taken off the shelf. It is paid, so we will pack it next."
              : "The team can see this order. Stock for these pieces has been taken off the shelf. Pay the rider in cash when it arrives."}
          </p>
          {placed.instructions && placed.due !== 0 && (
            <div className="mt-6 rounded-2xl bg-brand-paper p-5 ring-1 ring-brand-ink/8">
              <p className="eyebrow">How to pay</p>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">{placed.instructions}</p>
            </div>
          )}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={`/order?number=${encodeURIComponent(placed.number)}`} className={buttonVariants({ size: "lg" })}>
              Check this order
            </Link>
            <Link href="/shop" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Keep browsing
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (empty) {
    return (
      <div className="store-wrap py-10 md:py-16">
        <div className="panel mx-auto flex max-w-2xl flex-col items-start p-6 sm:p-10">
          <span className="grid size-12 place-items-center rounded-full bg-brand-ink/6 text-brand-ink/60">
            <ShoppingBag className="size-6" aria-hidden />
          </span>
          <h1 className="mt-6 font-serif text-4xl tracking-tight sm:text-5xl">Nothing to check out.</h1>
          <Link href="/shop" className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
            Shop the range
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="store-wrap py-8 md:py-12">
      <header>
        <p className="eyebrow">Checkout</p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight md:text-5xl">Where should it go?</h1>
      </header>
      <div className="mt-6 grid items-start gap-6 md:mt-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-10 xl:grid-cols-[minmax(0,46rem)_26rem] xl:justify-between">
        <form
          ref={formRef}
          className="flex min-w-0 flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            setPending(true);
            setError(null);
            const payload = {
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
            };
            void fetch("/api/store/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })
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
              .catch((err: unknown) => {
                if (isOffline(err)) {
                  queueOrder(payload);
                  try {
                    sessionStorage.removeItem(CHECKOUT_KEY);
                  } catch {
                    // Private browsing. Nothing was kept.
                  }
                  clearCart();
                  setQueued(true);
                  return;
                }
                setError(err instanceof Error ? err.message : "Could not place the order");
              })
              .finally(() => setPending(false));
          }}
        >
          {saved.length > 0 && (
            <div className="panel p-5 sm:p-7">
              <p className="text-sm font-medium">Your saved addresses</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {saved.map((address) => (
                  <Button key={address.id} type="button" variant="outline" onClick={() => applyAddress(address)}>
                    <MapPin className="text-brand-ink/45" aria-hidden />
                    {address.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <Section step={1} title="Contact">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" name="name" autoComplete="name" />
              <Field label="Phone" name="phone" autoComplete="tel" inputMode="tel" onBlur={saveCheckout} />
            </div>
            <label className="grid gap-1.5 text-sm font-medium">
              <span>Email <span className="font-normal text-muted-foreground">(optional, for order updates)</span></span>
              <input name="email" type="email" autoComplete="email" maxLength={120} onBlur={saveCheckout} className={cn(fieldClass, "font-normal")} />
            </label>
          </Section>

          <Section step={2} title="Delivery">
            {canQuote && (
              <label className="grid gap-1.5 text-sm font-medium">
                <span>City</span>
                <input
                  name="city"
                  required
                  list="checkout-cities"
                  autoComplete="address-level2"
                  maxLength={60}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={cn(fieldClass, "font-normal")}
                />
                <datalist id="checkout-cities">
                  {(quote?.cities ?? []).map((name) => <option key={name} value={name} />)}
                </datalist>
              </label>
            )}
            <label className="grid gap-1.5 text-sm font-medium">
              <span>Address</span>
              <textarea name="address" required rows={3} autoComplete="street-address" onBlur={saveCheckout} className={cn(fieldClass, "h-auto min-h-24 py-3 leading-relaxed font-normal")} />
            </label>
          </Section>

          <Section step={3} title="Payment">
            <fieldset className="min-w-0">
              <legend className="text-sm font-medium">Pay with</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {methods.map((item) => {
                  const Icon = METHOD_ICON[item.id];
                  const on = method === item.id;
                  return (
                    <label
                      key={item.id}
                      className={cn(
                        "relative flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 transition-[border-color,box-shadow,background-color] has-focus-visible:ring-3 has-focus-visible:ring-ring/25",
                        on ? "border-brand-ink bg-brand-yellow/10 ring-1 ring-brand-ink" : "border-input hover:border-brand-ink/40",
                      )}
                    >
                      <input type="radio" name="method" value={item.id} checked={on} onChange={() => setMethod(item.id)} className="sr-only" />
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", on ? "bg-brand-ink text-white" : "bg-brand-ink/6 text-brand-ink/70")}>
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{item.label}</span>
                        <span className="block text-xs text-muted-foreground">{item.note}</span>
                      </span>
                      <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-full border", on ? "border-brand-ink bg-brand-ink text-white" : "border-brand-ink/25 bg-white text-transparent")}>
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            {method === "cod" && (
              <label className="grid gap-1.5 text-sm font-medium">
                <span>Send this again</span>
                <select value={repeat} onChange={(e) => setRepeat(e.target.value)} className={cn(fieldClass, "font-normal")}>
                  <option value="0">Just this once</option>
                  <option value="7">Every week</option>
                  <option value="14">Every 2 weeks</option>
                  <option value="30">Every month</option>
                </select>
                <span className="text-xs leading-relaxed font-normal text-muted-foreground">For things you buy regularly. Each repeat is a new cash-on-delivery order; you can pause or stop it any time from the Track order page.</span>
              </label>
            )}
          </Section>

          {error && <p role="alert" className="rounded-2xl bg-destructive/8 px-4 py-3 text-sm text-destructive ring-1 ring-destructive/20">{error}</p>}
          <Button type="submit" variant="brand" size="lg" disabled={pending || items.length === 0} className="h-14 w-full text-base tabular-nums">
            {pending ? "Placing…" : `Place order · ${rupees(toPay)}`}
          </Button>
          <p className="text-sm leading-relaxed text-brand-ink/55">The order is saved for the team. You pay the rider in cash when it arrives. Stock comes off the product until the order is cancelled.</p>
        </form>

        <aside className="panel order-first min-w-0 p-5 sm:p-6 lg:sticky lg:top-28 lg:order-last">
          <p className="eyebrow hidden lg:block">Your order</p>
          <button type="button" aria-expanded={showLines} className="flex w-full items-center justify-between gap-3 text-start lg:hidden" onClick={() => setShowLines((open) => !open)}>
            <span className="eyebrow flex items-center gap-1.5">
              Your order
              <ChevronDown className={cn("size-4 transition-transform", showLines && "rotate-180")} aria-hidden />
            </span>
            <span className="text-base font-semibold tabular-nums">{rupees(toPay)}</span>
          </button>
          <div className={cn("lg:block", showLines ? "block" : "hidden")}>
            <ul className="mt-4 grid gap-4 text-sm">
              {lines.map(({ line, product }) => (
                <li key={line.code} className="flex items-center gap-3">
                  {product ? (
                    <ProductThumb product={product} className="size-14 rounded-xl ring-1 ring-brand-ink/8" />
                  ) : (
                    <span aria-hidden className="size-14 shrink-0 rounded-xl bg-brand-ink/6" />
                  )}
                  <span className="min-w-0 flex-1 leading-snug">{product?.name ?? line.code} × {line.qty}</span>
                  <span className="shrink-0 text-end tabular-nums">{product ? <Price amount={product.sell_price * line.qty} compare={product.compare_at != null ? product.compare_at * line.qty : null} /> : ""}</span>
                </li>
              ))}
            </ul>
            {note && <p className="mt-4 rounded-xl bg-brand-paper px-3.5 py-3 text-sm leading-relaxed text-brand-ink/65">Note: {note}</p>}
          </div>

          {canQuote && (
            <div className="mt-5 border-t border-brand-ink/10 pt-5">
              <label htmlFor="discount-code" className="text-sm font-medium">Discount code</label>
              <div className="mt-1.5 flex gap-2">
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
                  className={cn(fieldClass, "flex-1 uppercase")}
                />
                <Button type="button" variant="outline" className="h-11 rounded-xl px-5" onClick={() => setCode(codeInput.trim())}>
                  Apply
                </Button>
              </div>
              {code && quote?.code_error && <p role="alert" className="mt-2 text-sm text-destructive">{quote.code_error}</p>}
            </div>
          )}

          {canQuote && (
            <div className="mt-4">
              <label htmlFor="gift-card" className="text-sm font-medium">Gift card</label>
              <div className="mt-1.5 flex gap-2">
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
                  className={cn(fieldClass, "flex-1 uppercase")}
                />
                <Button type="button" variant="outline" disabled={giftPending} className="h-11 rounded-xl px-5" onClick={checkGift}>
                  {giftPending ? "Checking…" : "Apply"}
                </Button>
              </div>
              {giftError && <p role="alert" className="mt-2 text-sm text-destructive">{giftError}</p>}
              {gift && (
                <p role="status" className="mt-2 rounded-xl bg-success/8 px-3.5 py-2.5 text-sm text-brand-ink/80">
                  {rupees(gift.balance)} on this card.{" "}
                  <button type="button" className="text-link" onClick={() => { setGift(null); setGiftInput(""); }}>Remove</button>
                </p>
              )}
            </div>
          )}

          {quote && (
            <dl className="mt-5 grid gap-2.5 border-t border-brand-ink/10 pt-5 text-sm">
              <Row label="Subtotal" value={rupees(quote.subtotal)} />
              {quote.discount > 0 && <Row label={quote.discount_code ?? quote.discount_title ?? "Discount"} value={`− ${rupees(quote.discount)}`} />}
              <Row label="Delivery" value={quote.shipping > 0 ? rupees(quote.shipping) : "Free"} />
              {quote.tax > 0 && <Row label={quote.tax_included ? `Includes tax (${quote.tax_percent}%)` : `Tax (${quote.tax_percent}%)`} value={rupees(quote.tax)} />}
              {giftPays > 0 && <Row label="Gift card" value={`− ${rupees(giftPays)}`} />}
            </dl>
          )}
          <div className="mt-5 flex items-end justify-between gap-3 border-t border-brand-ink/10 pt-5">
            <span className="pb-1 text-sm font-medium">Total</span>
            <span className="text-end">
              <span className="block font-serif text-4xl tracking-tight tabular-nums">{rupees(toPay)}</span>
              <AltPrice amount={toPay} className="mt-1 block text-sm text-brand-ink/50" />
            </span>
          </div>
          <Link href="/cart" className="text-link mt-4 inline-block text-sm">
            Edit cart
          </Link>
        </aside>
      </div>
    </div>
  );
}

function Section({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className="panel p-5 sm:p-7">
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-ink text-xs font-semibold text-white tabular-nums">{step}</span>
        <h2 className="font-serif text-2xl tracking-tight">{title}</h2>
      </div>
      <div className="mt-5 grid gap-4">{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="min-w-0 text-brand-ink/60">{label}</dt>
      <dd className="shrink-0 tabular-nums">{value}</dd>
    </div>
  );
}

function Field({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <span>{label}</span>
      <input required {...props} className={cn(fieldClass, "font-normal")} />
    </label>
  );
}
