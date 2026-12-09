"use client";

import { useState } from "react";

import { rupees } from "@/lib/store/money";

type Line = { name: string; qty: number; unit_price: number };

type Found = {
  number: string;
  status: string;
  paid: boolean;
  total: number;
  items: Line[];
  tracking?: { courier: string | null; tracking_number: string | null; shipped_at: string | null; discount: number | null; shipping: number | null; refunded: number | null } | null;
};

const STATUS: Record<string, string> = {
  placed: "Placed",
  packed: "Packed",
  shipped: "On its way",
  delivered: "Delivered",
  returned: "Returned",
  cancelled: "Cancelled",
};

export function OrderLookup({ initialNumber }: { initialNumber: string }) {
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="mt-10 grid max-w-lg gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setPending(true);
        setError(null);
        setFound(null);
        void fetch("/api/store/orders/lookup", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            number: data.get("number"),
            phone: data.get("phone"),
          }),
        })
          .then(async (res) => {
            const body = (await res.json().catch(() => null)) as (Found & { error?: string }) | null;
            if (!body || !res.ok) throw new Error(body?.error || "No order with that number and phone.");
            setFound(body);
          })
          .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not look up that order."))
          .finally(() => setPending(false));
      }}
    >
      <label className="grid gap-2 text-sm font-medium">
        Order number
        <input name="number" required defaultValue={initialNumber} autoComplete="off" className="h-12 rounded-full border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink" />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Phone on the order
        <input name="phone" required autoComplete="tel" inputMode="tel" className="h-12 rounded-full border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink" />
      </label>
      <button type="submit" disabled={pending} className="h-12 rounded-full bg-brand-ink text-sm font-medium text-white disabled:opacity-60">
        {pending ? "Looking…" : "Check order"}
      </button>
      {error && <p role="alert" className="text-sm text-brand-ink/70">{error}</p>}
      {found && (
        <div className="rounded-[1.25rem] bg-white p-6">
          <p className="font-serif text-3xl tracking-tight">{found.number}</p>
          <p className="mt-2 text-sm text-brand-ink/70">
            {STATUS[found.status] ?? found.status}
            {" · "}
            {found.paid ? "Payment confirmed" : "Payment not confirmed yet"}
          </p>
          <ul className="mt-4 grid gap-2 text-sm">
            {(found.items ?? []).map((line, index) => (
              <li key={`${line.name}-${index}`} className="flex justify-between gap-3">
                <span>{line.name} × {line.qty}</span>
                <span className="tabular-nums">{rupees(Number(line.unit_price) * line.qty)}</span>
              </li>
            ))}
          </ul>
          {found.tracking && (Number(found.tracking.discount) > 0 || Number(found.tracking.shipping) > 0) && (
            <ul className="mt-3 grid gap-2 border-t border-brand-ink/10 pt-3 text-sm text-brand-ink/70">
              {Number(found.tracking.discount) > 0 && (
                <li className="flex justify-between gap-3"><span>Discount</span><span className="tabular-nums">− {rupees(Number(found.tracking.discount))}</span></li>
              )}
              {Number(found.tracking.shipping) > 0 && (
                <li className="flex justify-between gap-3"><span>Delivery</span><span className="tabular-nums">{rupees(Number(found.tracking.shipping))}</span></li>
              )}
            </ul>
          )}
          <p className="mt-4 font-serif text-3xl tracking-tight">{rupees(Number(found.total))}</p>
          {found.tracking && Number(found.tracking.refunded) > 0 && (
            <p className="mt-2 text-sm text-brand-ink/70">{rupees(Number(found.tracking.refunded))} refunded.</p>
          )}
          {found.tracking?.tracking_number && (
            <p className="mt-4 rounded-2xl bg-brand-paper px-4 py-3 text-sm">
              Sent{found.tracking.courier ? ` with ${found.tracking.courier}` : ""}. Tracking number: <span className="font-medium select-all">{found.tracking.tracking_number}</span>
            </p>
          )}
        </div>
      )}
    </form>
  );
}
