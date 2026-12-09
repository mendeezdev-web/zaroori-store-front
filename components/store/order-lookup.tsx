"use client";

import { useState, type FormEvent } from "react";

import { rupees } from "@/lib/store/money";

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
type Repeat = { id: string; items: { code: string; qty: number }[]; every_days: number; next_on: string; status: "active" | "paused" };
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

const input = "h-12 rounded-full border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink";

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

  return (
    <div className="mt-10 grid max-w-lg gap-6">
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          look(String(data.get("number") ?? ""), String(data.get("phone") ?? ""));
        }}
      >
        <label className="grid gap-2 text-sm font-medium">
          Order number
          <input name="number" required defaultValue={initialNumber} autoComplete="off" className={input} />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Phone on the order
          <input name="phone" required autoComplete="tel" inputMode="tel" className={input} />
        </label>
        <button type="submit" disabled={pending} className="h-12 rounded-full bg-brand-ink text-sm font-medium text-white disabled:opacity-60">
          {pending ? "Looking…" : "Check order"}
        </button>
        {error && <p role="alert" className="text-sm text-brand-ink/70">{error}</p>}
      </form>

      {found && (
        <div className="rounded-[1.25rem] bg-white p-6">
          <p className="font-serif text-3xl tracking-tight">{found.number}</p>
          <p className="mt-2 text-sm text-brand-ink/70">
            {STATUS[found.status] ?? found.status}
            {" · "}
            {found.paid ? "Payment confirmed" : "Payment not confirmed yet"}
            {t?.placed_at ? ` · Placed ${day(t.placed_at)}` : ""}
          </p>
          <ul className="mt-4 grid gap-2 text-sm">
            {(found.items ?? []).map((line, index) => (
              <li key={`${line.name}-${index}`} className="flex justify-between gap-3">
                <span>{line.name} × {line.qty}</span>
                <span className="tabular-nums">{rupees(Number(line.unit_price) * line.qty)}</span>
              </li>
            ))}
          </ul>
          {t && (Number(t.discount) > 0 || Number(t.shipping) > 0 || Number(t.gift_card) > 0) && (
            <ul className="mt-3 grid gap-2 border-t border-brand-ink/10 pt-3 text-sm text-brand-ink/70">
              {Number(t.discount) > 0 && <li className="flex justify-between gap-3"><span>Discount</span><span className="tabular-nums">− {rupees(Number(t.discount))}</span></li>}
              {Number(t.shipping) > 0 && <li className="flex justify-between gap-3"><span>Delivery</span><span className="tabular-nums">{rupees(Number(t.shipping))}</span></li>}
              {Number(t.gift_card) > 0 && <li className="flex justify-between gap-3"><span>Paid by gift card</span><span className="tabular-nums">− {rupees(Number(t.gift_card))}</span></li>}
            </ul>
          )}
          <p className="mt-4 font-serif text-3xl tracking-tight">{rupees(due != null && Number(t?.gift_card) > 0 ? due : Number(found.total))}</p>
          {t && Number(t.refunded) > 0 && <p className="mt-2 text-sm text-brand-ink/70">{rupees(Number(t.refunded))} refunded.</p>}

          {t?.tracking_number && (
            <p className="mt-4 rounded-2xl bg-brand-paper px-4 py-3 text-sm">
              Sent{t.courier ? ` with ${t.courier}` : ""}. Tracking number: <span className="font-medium select-all">{t.tracking_number}</span>
              {t.tracking_url && /^https:\/\//.test(t.tracking_url) && (
                <>
                  {" "}
                  <a href={t.tracking_url} target="_blank" rel="noreferrer" className="underline decoration-brand-yellow decoration-2 underline-offset-4">Track the parcel</a>
                </>
              )}
            </p>
          )}

          {!found.paid && found.status !== "cancelled" && t?.payment_method && t.payment_method !== "cod" && due !== 0 && (
            <PaymentProof number={found.number} phone={phone} due={due ?? Number(found.total)} instructions={t.instructions ?? null} sentRef={t.payment_ref ?? null} onSent={() => look(found.number, phone)} />
          )}
          {!found.paid && t?.payment_method === "cod" && found.status !== "cancelled" && due !== 0 && (
            <p className="mt-4 text-sm text-brand-ink/70">Pay {rupees(due ?? Number(found.total))} in cash to the rider.{t.instructions ? ` ${t.instructions}` : ""}</p>
          )}

          {files.length > 0 && (
            <div className="mt-4 rounded-2xl bg-brand-paper px-4 py-3 text-sm">
              <p className="font-medium">Your downloads</p>
              <ul className="mt-2 grid gap-1.5">
                {files.map((file) => (
                  <li key={file.url}>
                    <a href={file.url} className="underline decoration-brand-yellow decoration-2 underline-offset-4">Download {file.name}</a>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-brand-ink/50">These links work for one hour. Look the order up again for new ones.</p>
            </div>
          )}
          {repeats.length > 0 && (
            <div className="mt-4 rounded-2xl bg-brand-paper px-4 py-3 text-sm">
              <p className="font-medium">Your repeat orders</p>
              {repeatError && <p role="alert" className="mt-1 text-brand-ink/70">{repeatError}</p>}
              <ul className="mt-2 grid gap-3">
                {repeats.map((repeat) => (
                  <li key={repeat.id}>
                    <p>
                      {(Array.isArray(repeat.items) ? repeat.items : []).map((item) => `${item.qty} × ${item.code}`).join(", ")}
                      {" · "}
                      {repeat.every_days === 7 ? "every week" : repeat.every_days === 14 ? "every 2 weeks" : repeat.every_days === 30 ? "every month" : `every ${repeat.every_days} days`}
                      {repeat.status === "active" ? ` · next on ${repeat.next_on}` : " · paused"}
                    </p>
                    <p className="mt-1 flex gap-4">
                      <button type="button" className="underline decoration-brand-yellow decoration-2 underline-offset-4" onClick={() => setRepeatStatus(repeat.id, repeat.status === "active" ? "paused" : "active")}>
                        {repeat.status === "active" ? "Pause" : "Resume"}
                      </button>
                      <button type="button" className="underline decoration-brand-yellow decoration-2 underline-offset-4" onClick={() => { if (window.confirm("Stop this repeat order for good?")) setRepeatStatus(repeat.id, "ended"); }}>
                        Stop for good
                      </button>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {t?.return_status && <p className="mt-4 rounded-2xl bg-brand-paper px-4 py-3 text-sm">{RETURN_STATUS[t.return_status] ?? "We have your return request."}</p>}
          {canReturn && <ReturnRequest number={found.number} phone={phone} items={found.items ?? []} onSent={() => look(found.number, phone)} />}
        </div>
      )}

      {found && past && past.length > 0 && (
        <section aria-label="Your other orders" className="rounded-[1.25rem] bg-white p-6">
          <h2 className="font-serif text-2xl tracking-tight">Your other orders</h2>
          <ul className="mt-3 grid divide-y divide-brand-ink/10 text-sm">
            {past.map((order) => (
              <li key={order.number} className="flex items-center justify-between gap-3 py-2.5">
                <span>
                  <button type="button" className="font-medium underline decoration-brand-yellow decoration-2 underline-offset-4" onClick={() => look(order.number, phone)}>{order.number}</button>
                  <span className="block text-xs text-brand-ink/55">{day(order.created_at)} · {STATUS[order.status] ?? order.status}</span>
                </span>
                <span className="tabular-nums">{rupees(Number(order.total))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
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
    <div className="mt-4 rounded-2xl bg-brand-paper p-4 text-sm">
      <p className="font-medium">{rupees(due)} to pay</p>
      {instructions && <p className="mt-1 leading-relaxed whitespace-pre-line text-brand-ink/70">{instructions}</p>}
      {sentRef ? (
        <p className="mt-2 text-brand-ink/70">We have your transaction number <span className="font-medium">{sentRef}</span> and are checking the payment.</p>
      ) : (
        <form className="mt-3 grid gap-2" onSubmit={submit}>
          <label htmlFor="payment-ref" className="font-medium">Transaction number from your payment message</label>
          <div className="flex gap-2">
            <input id="payment-ref" name="ref" required minLength={4} maxLength={60} autoComplete="off" className="h-10 min-w-0 flex-1 rounded-full border border-brand-ink/10 bg-white px-4 outline-none focus:border-brand-ink" />
            <button type="submit" disabled={pending} className="h-10 rounded-full bg-brand-ink px-4 font-medium text-white disabled:opacity-60">{pending ? "Sending…" : "Send"}</button>
          </div>
          {error && <p role="alert" className="text-destructive">{error}</p>}
        </form>
      )}
    </div>
  );
}

function ReturnRequest({ number, phone, items, onSent }: { number: string; phone: string; items: Line[]; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!open) {
    return (
      <button type="button" className="mt-4 text-sm underline decoration-brand-yellow decoration-2 underline-offset-4" onClick={() => setOpen(true)}>
        Something wrong? Ask for a return
      </button>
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
    <form className="mt-4 grid gap-3 rounded-2xl bg-brand-paper p-4 text-sm" onSubmit={submit}>
      <p className="font-medium">Ask for a return</p>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-brand-ink/70">What are you sending back?</legend>
        {items.map((line) => (
          <label key={line.name} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <input type="checkbox" className="size-4 accent-brand-ink" checked={(picked[line.name] ?? 0) > 0} onChange={(e) => setPicked((prev) => ({ ...prev, [line.name]: e.target.checked ? line.qty : 0 }))} />
              {line.name}
            </span>
            {line.qty > 1 && (picked[line.name] ?? 0) > 0 && (
              <select aria-label={`How many of ${line.name}`} value={picked[line.name]} onChange={(e) => setPicked((prev) => ({ ...prev, [line.name]: Number(e.target.value) }))} className="h-8 rounded-full border border-brand-ink/10 bg-white px-2">
                {Array.from({ length: line.qty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            )}
          </label>
        ))}
      </fieldset>
      <label className="grid gap-1.5">
        <span className="text-brand-ink/70">What is wrong?</span>
        <textarea name="reason" required minLength={3} maxLength={500} rows={3} className="rounded-2xl border border-brand-ink/10 bg-white px-3 py-2 outline-none focus:border-brand-ink" />
      </label>
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-1 text-brand-ink/70">What would you like?</legend>
        <label className="flex items-center gap-2"><input type="radio" name="wants" value="refund" defaultChecked className="size-4 accent-brand-ink" />My money back</label>
        <label className="flex items-center gap-2"><input type="radio" name="wants" value="exchange" className="size-4 accent-brand-ink" />A replacement</label>
      </fieldset>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="h-10 rounded-full bg-brand-ink px-5 font-medium text-white disabled:opacity-60">{pending ? "Sending…" : "Send request"}</button>
        <button type="button" className="h-10 rounded-full border border-brand-ink/15 px-5 font-medium" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
