"use client";

import { useState, type FormEvent, type ReactNode } from "react";

import { Check, Download, PackageSearch, Truck } from "lucide-react";

import { rupees } from "@/lib/store/money";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Line = { name: string; qty: number; unit_price: number };

type Tracking = {
  courier: string | null;
  tracking_number: string | null;
  shipped_at: string | null;
  discount: number | null;
  shipping: number | null;
  refunded: number | null;
  // The rest arrive with the second database update.
  payment_method?: string | null;
  payment_ref?: string | null;
  gift_card?: number | null;
  due?: number | null;
  instructions?: string | null;
  tracking_url?: string | null;
  return_status?: string | null;
  placed_at?: string | null;
};

type Found = { number: string; status: string; paid: boolean; total: number; items: Line[]; tracking?: Tracking | null };
type Repeat = { id: string; items: { code: string; qty: number }[]; every_days: number; next_on: string; status: "active" | "paused"; waiting?: boolean };
type Past = { number: string; status: string; paid: boolean; total: number; created_at: string };

const STATUS: Record<string, string> = {
  placed: "Placed",
  packed: "Packed",
  shipped: "On its way",
  delivered: "Delivered",
  returned: "Returned",
  cancelled: "Cancelled",
};

const RETURN_STATUS: Record<string, string> = {
  requested: "We have your return request and will contact you on your phone.",
  approved: "Your return is approved. We will contact you to collect the pieces.",
  rejected: "Your return request was not accepted. Contact us if you have a question.",
  done: "Your return is finished.",
};

/** The steps an order moves through, in order. Cancelled and returned orders show no steps. */
const FLOW = ["placed", "packed", "shipped", "delivered"];

const input = cn(fieldClass, "font-normal");

function day(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

async function post<T>(url: string, body: unknown, fallback: string): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!json || !res.ok) throw new Error(json?.error || fallback);
  return json;
}

export function OrderLookup({ initialNumber }: { initialNumber: string }) {
  const [found, setFound] = useState<Found | null>(null);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [past, setPast] = useState<Past[] | null>(null);
  const [files, setFiles] = useState<{ name: string; url: string }[]>([]);
  const [repeats, setRepeats] = useState<Repeat[]>([]);
  const [repeatError, setRepeatError] = useState<string | null>(null);

  const loadRepeats = (number: string, withPhone: string) =>
    post<{ repeats: Repeat[] }>("/api/store/orders/self", { action: "repeats", number, phone: withPhone }, "")
      .then((result) => setRepeats(Array.isArray(result.repeats) ? result.repeats : []))
      .catch(() => setRepeats([]));
  const setRepeatStatus = (id: string, status: "active" | "paused" | "ended") => {
    if (!found) return;
    setRepeatError(null);
    post("/api/store/orders/self", { action: "repeat-status", number: found.number, phone, id, status }, "Could not change that. Try again.")
      .then(() => loadRepeats(found.number, phone))
      .catch((err: unknown) => setRepeatError(err instanceof Error ? err.message : "Could not change that. Try again."));
  };

  const look = (number: string, withPhone: string) => {
    setPending(true);
    setError(null);
    setFound(null);
    setFiles([]);
    setRepeats([]);
    post<Found>("/api/store/orders/lookup", { number, phone: withPhone }, "No order with that number and phone.")
      .then((body) => {
        setFound(body);
        setPhone(withPhone);
        // Other orders from the same phone. Quietly absent before the second database update.
        post<{ orders: Past[] }>("/api/store/orders/self", { action: "history", number: body.number, phone: withPhone }, "")
          .then((history) => setPast(history.orders.filter((order) => order.number !== body.number)))
          .catch(() => setPast(null));
        // Files to download, for a paid order with digital products. The links last one hour; looking the order up again renews them.
        post<{ files: { name: string; url: string }[] }>("/api/store/orders/self", { action: "downloads", number: body.number, phone: withPhone }, "")
          .then((result) => setFiles(Array.isArray(result.files) ? result.files : []))
          .catch(() => setFiles([]));
        void loadRepeats(body.number, withPhone);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not look up that order."))
      .finally(() => setPending(false));
  };

  const t = found?.tracking ?? null;
  const due = t?.due == null ? null : Number(t.due);
  const canReturn = found != null && t != null && "return_status" in t && !t.return_status && (found.status === "delivered" || found.status === "shipped");

  const at = found ? FLOW.indexOf(found.status) : -1;

  return (
    <div className="mt-8 grid gap-6 md:mt-10">
      <form
        className="panel grid max-w-2xl gap-4 p-5 sm:p-7"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          look(String(data.get("number") ?? ""), String(data.get("phone") ?? ""));
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Order number</span>
            <input name="number" required defaultValue={initialNumber} autoComplete="off" className={input} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Phone on the order</span>
            <input name="phone" required autoComplete="tel" inputMode="tel" className={input} />
          </label>
        </div>
        <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-fit sm:min-w-44">
          <PackageSearch aria-hidden />
          {pending ? "Looking…" : "Check order"}
        </Button>
        {error && <p role="alert" className="rounded-2xl bg-destructive/8 px-4 py-3 text-sm text-destructive ring-1 ring-destructive/20">{error}</p>}
      </form>

      {found && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
          <div className="grid min-w-0 gap-6">
            <section className="panel p-5 sm:p-7">
              <p className="font-serif text-3xl tracking-tight break-words sm:text-4xl">{found.number}</p>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-brand-ink/70">
                <Pill tone={found.status === "cancelled" || found.status === "returned" ? "bad" : found.status === "delivered" ? "good" : "ink"}>{STATUS[found.status] ?? found.status}</Pill>
                <Pill tone={found.paid ? "good" : "wait"}>
                  {found.paid && <Check className="size-3.5" aria-hidden />}
                  {found.paid ? "Payment confirmed" : "Payment not confirmed yet"}
                </Pill>
                {t?.placed_at ? <span className="text-muted-foreground">{`Placed ${day(t.placed_at)}`}</span> : null}
              </p>

              {at >= 0 && (
                <ol className="mt-7 grid grid-cols-4">
                  {FLOW.map((step, index) => {
                    const done = index <= at;
                    return (
                      <li key={step} aria-current={index === at ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
                        {index > 0 && <span aria-hidden className={cn("absolute end-1/2 top-3.5 h-0.5 w-full -translate-y-1/2", done ? "bg-brand-ink" : "bg-brand-ink/12")} />}
                        <span aria-hidden className={cn("relative grid size-7 place-items-center rounded-full border-2", done ? "border-brand-ink bg-brand-ink text-white" : "border-brand-ink/15 bg-white", index === at && "ring-4 ring-brand-yellow/50")}>
                          {done && <Check className="size-3.5" strokeWidth={3} />}
                        </span>
                        <span className={cn("px-0.5 text-xs leading-tight", index === at ? "font-semibold" : done ? "text-brand-ink/80" : "text-brand-ink/45")}>{STATUS[step]}</span>
                      </li>
                    );
                  })}
                </ol>
              )}

              {t?.tracking_number && (
                <p className="mt-6 flex gap-3 rounded-2xl bg-brand-paper px-4 py-3.5 text-sm leading-relaxed">
                  <Truck className="mt-0.5 size-4 shrink-0 text-brand-ink/50" aria-hidden />
                  <span className="min-w-0 break-words">
                    Sent{t.courier ? ` with ${t.courier}` : ""}. Tracking number: <span className="font-medium select-all">{t.tracking_number}</span>
                    {t.tracking_url && /^https:\/\//.test(t.tracking_url) && (
                      <>
                        {" "}
                        <a href={t.tracking_url} target="_blank" rel="noreferrer" className="text-link">Track the parcel</a>
                      </>
                    )}
                  </span>
                </p>
              )}

              {!found.paid && t?.payment_method === "cod" && found.status !== "cancelled" && due !== 0 && (
                <p className="mt-4 rounded-2xl bg-brand-yellow/15 px-4 py-3.5 text-sm leading-relaxed text-brand-ink/80">Pay {rupees(due ?? Number(found.total))} in cash to the rider.{t.instructions ? ` ${t.instructions}` : ""}</p>
              )}
              {t?.return_status && <p className="mt-4 rounded-2xl bg-brand-paper px-4 py-3.5 text-sm leading-relaxed">{RETURN_STATUS[t.return_status] ?? "We have your return request."}</p>}
            </section>

            {!found.paid && found.status !== "cancelled" && t?.payment_method && t.payment_method !== "cod" && due !== 0 && (
              <PaymentProof number={found.number} phone={phone} due={due ?? Number(found.total)} instructions={t.instructions ?? null} sentRef={t.payment_ref ?? null} onSent={() => look(found.number, phone)} />
            )}

            {files.length > 0 && (
              <section className="panel p-5 text-sm sm:p-7">
                <h2 className="font-serif text-2xl tracking-tight">Your downloads</h2>
                <ul className="mt-4 grid gap-2.5">
                  {files.map((file) => (
                    <li key={file.url} className="flex items-start gap-2.5">
                      <Download className="mt-0.5 size-4 shrink-0 text-brand-ink/50" aria-hidden />
                      <a href={file.url} className="text-link min-w-0 break-words">Download {file.name}</a>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-muted-foreground">These links work for one hour. Look the order up again for new ones.</p>
              </section>
            )}

            {repeats.length > 0 && (
              <section className="panel p-5 text-sm sm:p-7">
                <h2 className="font-serif text-2xl tracking-tight">Your repeat orders</h2>
                {repeatError && <p role="alert" className="mt-3 rounded-xl bg-destructive/8 px-3.5 py-2.5 text-destructive">{repeatError}</p>}
                <ul className="mt-2 grid divide-y divide-brand-ink/10">
                  {repeats.map((repeat) => (
                    <li key={repeat.id} className="py-4 last:pb-0">
                      <p className="leading-relaxed">
                        {(Array.isArray(repeat.items) ? repeat.items : []).map((item) => `${item.qty} × ${item.code}`).join(", ")}
                        {" · "}
                        {repeat.every_days === 7 ? "every week" : repeat.every_days === 14 ? "every 2 weeks" : repeat.every_days === 30 ? "every month" : `every ${repeat.every_days} days`}
                        {repeat.status === "active" ? ` · next on ${repeat.next_on}` : repeat.waiting ? " · waiting for us to confirm it with you" : " · paused"}
                      </p>
                      <p className="mt-3 flex flex-wrap gap-2">
                        {!repeat.waiting && (
                          <Button type="button" variant="outline" size="sm" onClick={() => setRepeatStatus(repeat.id, repeat.status === "active" ? "paused" : "active")}>
                            {repeat.status === "active" ? "Pause" : "Resume"}
                          </Button>
                        )}
                        <Button type="button" variant="destructive" size="sm" onClick={() => { if (window.confirm("Stop this repeat order for good?")) setRepeatStatus(repeat.id, "ended"); }}>
                          Stop for good
                        </Button>
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {canReturn && <ReturnRequest number={found.number} phone={phone} items={found.items ?? []} onSent={() => look(found.number, phone)} />}
          </div>

          <aside className="panel min-w-0 p-5 sm:p-6 lg:sticky lg:top-28">
            <p className="eyebrow">Your order</p>
            <ul className="mt-4 grid gap-3 text-sm">
              {(found.items ?? []).map((line, index) => (
                <li key={`${line.name}-${index}`} className="flex justify-between gap-3">
                  <span className="min-w-0 leading-snug">{line.name} × {line.qty}</span>
                  <span className="shrink-0 tabular-nums">{rupees(Number(line.unit_price) * line.qty)}</span>
                </li>
              ))}
            </ul>
            {t && (Number(t.discount) > 0 || Number(t.shipping) > 0 || Number(t.gift_card) > 0) && (
              <ul className="mt-5 grid gap-2.5 border-t border-brand-ink/10 pt-5 text-sm text-brand-ink/70">
                {Number(t.discount) > 0 && <li className="flex justify-between gap-3"><span>Discount</span><span className="tabular-nums">− {rupees(Number(t.discount))}</span></li>}
                {Number(t.shipping) > 0 && <li className="flex justify-between gap-3"><span>Delivery</span><span className="tabular-nums">{rupees(Number(t.shipping))}</span></li>}
                {Number(t.gift_card) > 0 && <li className="flex justify-between gap-3"><span>Paid by gift card</span><span className="tabular-nums">− {rupees(Number(t.gift_card))}</span></li>}
              </ul>
            )}
            <div className="mt-5 flex items-end justify-between gap-3 border-t border-brand-ink/10 pt-5">
              <span className="pb-1 text-sm font-medium">Total</span>
              <p className="font-serif text-3xl tracking-tight tabular-nums">{rupees(due != null && Number(t?.gift_card) > 0 ? due : Number(found.total))}</p>
            </div>
            {t && Number(t.refunded) > 0 && <p className="mt-3 text-end text-sm text-brand-ink/70">{rupees(Number(t.refunded))} refunded.</p>}
          </aside>
        </div>
      )}

      {found && past && past.length > 0 && (
        <section aria-label="Your other orders" className="panel p-5 sm:p-7">
          <h2 className="font-serif text-2xl tracking-tight">Your other orders</h2>
          <ul className="mt-2 grid divide-y divide-brand-ink/10 text-sm">
            {past.map((order) => (
              <li key={order.number} className="flex items-center justify-between gap-3 py-3.5 last:pb-0">
                <span className="min-w-0">
                  <button type="button" className="text-link font-medium break-all" onClick={() => look(order.number, phone)}>{order.number}</button>
                  <span className="mt-1 block text-xs text-muted-foreground">{day(order.created_at)} · {STATUS[order.status] ?? order.status}</span>
                </span>
                <span className="shrink-0 tabular-nums">{rupees(Number(order.total))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Pill({ tone, children }: { tone: "ink" | "good" | "wait" | "bad"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium",
        tone === "ink" && "bg-brand-ink text-white",
        tone === "good" && "bg-success/10 text-success",
        tone === "wait" && "bg-brand-yellow/25 text-brand-ink",
        tone === "bad" && "bg-destructive/10 text-destructive",
      )}
    >
      {children}
    </span>
  );
}

function PaymentProof({ number, phone, due, instructions, sentRef, onSent }: { number: string; phone: string; due: number; instructions: string | null; sentRef: string | null; onSent: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const ref = String(new FormData(e.currentTarget).get("ref") ?? "");
    setPending(true);
    setError(null);
    post("/api/store/orders/self", { action: "payment", number, phone, ref }, "Could not save that. Try again.")
      .then(onSent)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not save that. Try again."))
      .finally(() => setPending(false));
  };
  return (
    <section className="panel p-5 text-sm sm:p-7">
      <p className="font-serif text-2xl tracking-tight tabular-nums">{rupees(due)} to pay</p>
      {instructions && <p className="mt-3 rounded-2xl bg-brand-paper px-4 py-3.5 leading-relaxed whitespace-pre-line text-brand-ink/75">{instructions}</p>}
      {sentRef ? (
        <p className="mt-4 rounded-2xl bg-success/8 px-4 py-3.5 leading-relaxed text-brand-ink/80">We have your transaction number <span className="font-medium break-all">{sentRef}</span> and are checking the payment.</p>
      ) : (
        <form className="mt-4 grid gap-1.5" onSubmit={submit}>
          <label htmlFor="payment-ref" className="font-medium">Transaction number from your payment message</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="payment-ref" name="ref" required minLength={4} maxLength={60} autoComplete="off" className={cn(fieldClass, "sm:flex-1")} />
            <Button type="submit" disabled={pending} className="h-11 px-6">{pending ? "Sending…" : "Send"}</Button>
          </div>
          {error && <p role="alert" className="mt-1 text-destructive">{error}</p>}
        </form>
      )}
    </section>
  );
}

function ReturnRequest({ number, phone, items, onSent }: { number: string; phone: string; items: Line[]; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!open) {
    return (
      <div className="panel flex p-5 sm:px-7">
        <button type="button" className="text-link text-start text-sm" onClick={() => setOpen(true)}>
          Something wrong? Ask for a return
        </button>
      </div>
    );
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const chosen = Object.entries(picked).filter(([, qty]) => qty > 0).map(([name, qty]) => ({ name, qty }));
    if (chosen.length === 0) return setError("Pick what you want to send back.");
    setPending(true);
    setError(null);
    post("/api/store/orders/self", { action: "return", number, phone, reason: data.get("reason"), wants: data.get("wants"), items: chosen }, "Could not send that. Try again.")
      .then(onSent)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not send that. Try again."))
      .finally(() => setPending(false));
  };

  return (
    <form className="panel grid gap-5 p-5 text-sm sm:p-7" onSubmit={submit}>
      <p className="font-serif text-2xl tracking-tight">Ask for a return</p>
      <fieldset className="min-w-0">
        <legend className="font-medium">What are you sending back?</legend>
        <div className="mt-2 grid gap-2">
          {items.map((line) => (
            <label key={line.name} className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-input bg-white px-3.5 py-2 transition-colors has-checked:border-brand-ink has-checked:bg-brand-yellow/10">
              <span className="flex min-w-0 items-center gap-2.5">
                <input type="checkbox" className="size-4 shrink-0 accent-brand-ink" checked={(picked[line.name] ?? 0) > 0} onChange={(e) => setPicked((prev) => ({ ...prev, [line.name]: e.target.checked ? line.qty : 0 }))} />
                {line.name}
              </span>
              {line.qty > 1 && (picked[line.name] ?? 0) > 0 && (
                <select aria-label={`How many of ${line.name}`} value={picked[line.name]} onChange={(e) => setPicked((prev) => ({ ...prev, [line.name]: Number(e.target.value) }))} className="h-8 shrink-0 rounded-lg border border-input bg-white px-2 outline-none focus-visible:border-brand-ink">
                  {Array.from({ length: line.qty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1.5">
        <span className="font-medium">What is wrong?</span>
        <textarea name="reason" required minLength={3} maxLength={500} rows={3} className={cn(fieldClass, "h-auto min-h-24 py-3 leading-relaxed")} />
      </label>
      <fieldset className="min-w-0">
        <legend className="font-medium">What would you like?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <label className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border border-input bg-white px-3.5 transition-colors has-checked:border-brand-ink has-checked:bg-brand-yellow/10"><input type="radio" name="wants" value="refund" defaultChecked className="size-4 accent-brand-ink" />My money back</label>
          <label className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border border-input bg-white px-3.5 transition-colors has-checked:border-brand-ink has-checked:bg-brand-yellow/10"><input type="radio" name="wants" value="exchange" className="size-4 accent-brand-ink" />A replacement</label>
        </div>
      </fieldset>
      {error && <p role="alert" className="rounded-xl bg-destructive/8 px-3.5 py-2.5 text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send request"}</Button>
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
