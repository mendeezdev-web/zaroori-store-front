"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { accountPost } from "@/lib/store/account-client";
import { rupees } from "@/lib/store/money";

export type AccountOrder = { number: string; status: string; paid: boolean; total: number; on: string; items: string[] };
type Address = { id: string; label: string; name: string; phone: string; address: string; city: string };
type Wish = { code: string; name: string; price: number; inStock: boolean };

const STATUS: Record<string, string> = { placed: "Placed", packed: "Packed", delivered: "Delivered", cancelled: "Cancelled" };
const input = "h-11 rounded-full border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink";
const label = "grid gap-1.5 text-sm font-medium";
const dark = "h-11 rounded-full bg-brand-ink px-5 text-sm font-medium text-white disabled:opacity-60";
const light = "h-11 rounded-full border border-brand-ink/15 px-5 text-sm font-medium disabled:opacity-60";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[1.25rem] bg-white p-6 ring-1 ring-brand-ink/10">
      <h2 className="font-serif text-2xl tracking-tight">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** One small form that posts to the account API and refreshes the page when it works. */
function useSend() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const send = (body: Record<string, unknown>, after?: () => void) => {
    setPending(true);
    setError(null);
    setDone(false);
    void accountPost(body).then((result) => {
      setPending(false);
      if (!result.ok) return setError(result.error);
      setDone(true);
      after?.();
      router.refresh();
    });
  };
  return { send, error, pending, done };
}

function fields(e: FormEvent<HTMLFormElement>): Record<string, string> {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
}

export function AccountHome({ account, orders, addresses, wishlist }: { account: { name: string; phone: string; email: string }; orders: AccountOrder[]; addresses: Address[]; wishlist: Wish[] }) {
  const router = useRouter();
  const claim = useSend();
  const address = useSend();
  const profile = useSend();
  const password = useSend();
  const wish = useSend();
  const [adding, setAdding] = useState(false);

  return (
    <div className="mt-10 grid items-start gap-6 lg:grid-cols-2">
      <Card title="Your orders">
        {orders.length === 0 ? (
          <p className="text-sm text-brand-ink/65">No orders in this account yet. Orders you place while signed in show here.</p>
        ) : (
          <ul className="grid divide-y divide-brand-ink/10 text-sm">
            {orders.map((order) => (
              <li key={order.number} className="py-3">
                <p className="flex items-baseline justify-between gap-3">
                  <Link href={`/order?number=${encodeURIComponent(order.number)}`} className="font-medium underline decoration-brand-yellow decoration-2 underline-offset-4">{order.number}</Link>
                  <span className="tabular-nums">{rupees(order.total)}</span>
                </p>
                <p className="mt-0.5 text-xs text-brand-ink/55">{order.on} · {STATUS[order.status] ?? order.status} · {order.paid ? "Paid" : "Payment not confirmed yet"}</p>
                <p className="mt-1 text-brand-ink/70">{order.items.join(", ")}</p>
              </li>
            ))}
          </ul>
        )}
        <form className="mt-5 grid gap-3 border-t border-brand-ink/10 pt-5" onSubmit={(e) => { const form = e.currentTarget; claim.send({ action: "claim", ...fields(e) }, () => form.reset()); }}>
          <p className="text-sm font-medium">Add an order you placed before</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>Order number<input name="number" required autoComplete="off" className={input} /></label>
            <label className={label}>Phone on that order<input name="phone" required inputMode="tel" defaultValue={account.phone} className={input} /></label>
          </div>
          {claim.error && <p role="alert" className="text-sm text-destructive">{claim.error}</p>}
          <div><button type="submit" disabled={claim.pending} className={light}>{claim.pending ? "Adding…" : "Add order"}</button></div>
        </form>
      </Card>

      <div className="grid gap-6">
        <Card title="Wishlist">
          {wishlist.length === 0 ? (
            <p className="text-sm text-brand-ink/65">Nothing saved yet. Tap “Save to wishlist” on a product.</p>
          ) : (
            <ul className="grid divide-y divide-brand-ink/10 text-sm">
              {wishlist.map((item) => (
                <li key={item.code} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    <Link href={`/shop/${encodeURIComponent(item.code)}`} className="font-medium underline decoration-brand-yellow decoration-2 underline-offset-4">{item.name}</Link>
                    <span className="block text-xs text-brand-ink/55">{rupees(item.price)} · {item.inStock ? "In stock" : "Out of stock"}</span>
                  </span>
                  <button type="button" disabled={wish.pending} className="text-sm underline underline-offset-4" onClick={() => wish.send({ action: "wishlist", code: item.code, on: false })}>Remove</button>
                </li>
              ))}
            </ul>
          )}
          {wish.error && <p role="alert" className="mt-2 text-sm text-destructive">{wish.error}</p>}
        </Card>

        <Card title="Addresses">
          {addresses.length === 0 && !adding && <p className="text-sm text-brand-ink/65">No saved address. Save one to fill in checkout with a tap.</p>}
          <ul className="grid gap-3 text-sm">
            {addresses.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 rounded-2xl bg-brand-paper p-4">
                <span>
                  <span className="font-medium">{item.label}</span>
                  <span className="block text-brand-ink/70">{item.name} · {item.phone}</span>
                  <span className="block text-brand-ink/70">{item.address}{item.city ? `, ${item.city}` : ""}</span>
                </span>
                <button type="button" disabled={address.pending} className="shrink-0 underline underline-offset-4" aria-label={`Remove the ${item.label} address`} onClick={() => address.send({ action: "address-delete", id: item.id })}>Remove</button>
              </li>
            ))}
          </ul>
          {adding ? (
            <form className="mt-4 grid gap-3" onSubmit={(e) => address.send({ action: "address-add", ...fields(e) }, () => setAdding(false))}>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={label}>Label<input name="label" required maxLength={30} defaultValue="Home" className={input} /></label>
                <label className={label}>City<input name="city" maxLength={60} autoComplete="address-level2" className={input} /></label>
                <label className={label}>Name<input name="name" required maxLength={120} defaultValue={account.name} autoComplete="name" className={input} /></label>
                <label className={label}>Phone<input name="phone" required minLength={6} maxLength={20} inputMode="tel" defaultValue={account.phone} autoComplete="tel" className={input} /></label>
              </div>
              <label className={label}>Address<textarea name="address" required minLength={4} maxLength={500} rows={3} autoComplete="street-address" className="rounded-2xl border border-brand-ink/10 bg-white px-4 py-3 font-normal outline-none focus:border-brand-ink" /></label>
              {address.error && <p role="alert" className="text-sm text-destructive">{address.error}</p>}
              <div className="flex gap-2">
                <button type="submit" disabled={address.pending} className={dark}>{address.pending ? "Saving…" : "Save address"}</button>
                <button type="button" className={light} onClick={() => setAdding(false)}>Cancel</button>
              </div>
            </form>
          ) : (
            <button type="button" className={`${light} mt-4`} onClick={() => setAdding(true)}>Add an address</button>
          )}
          {!adding && address.error && <p role="alert" className="mt-2 text-sm text-destructive">{address.error}</p>}
        </Card>

        <Card title="Your details">
          <form className="grid gap-3" onSubmit={(e) => profile.send({ action: "profile", ...fields(e) })}>
            <label className={label}>Name<input name="name" required maxLength={120} defaultValue={account.name} autoComplete="name" className={input} /></label>
            <label className={label}>
              <span>Email <span className="font-normal text-brand-ink/50">(optional)</span></span>
              <input name="email" type="email" maxLength={120} defaultValue={account.email} autoComplete="email" className={input} />
            </label>
            <p className="text-sm text-brand-ink/65">You sign in with {account.phone}. To change the phone, contact us.</p>
            {profile.error && <p role="alert" className="text-sm text-destructive">{profile.error}</p>}
            <div className="flex items-center gap-3">
              <button type="submit" disabled={profile.pending} className={light}>{profile.pending ? "Saving…" : "Save details"}</button>
              {profile.done && <span role="status" className="text-sm text-brand-ink/65">Saved</span>}
            </div>
          </form>
          <form className="mt-6 grid gap-3 border-t border-brand-ink/10 pt-6" onSubmit={(e) => { const form = e.currentTarget; password.send({ action: "password", ...fields(e) }, () => form.reset()); }}>
            <label className={label}>Current password<input name="current" type="password" required autoComplete="current-password" className={input} /></label>
            <label className={label}>New password<input name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className={input} /></label>
            {password.error && <p role="alert" className="text-sm text-destructive">{password.error}</p>}
            <div className="flex items-center gap-3">
              <button type="submit" disabled={password.pending} className={light}>{password.pending ? "Saving…" : "Change password"}</button>
              {password.done && <span role="status" className="text-sm text-brand-ink/65">Changed. Other devices were signed out.</span>}
            </div>
          </form>
          <button
            type="button"
            className="mt-6 text-sm underline underline-offset-4"
            onClick={() => void accountPost({ action: "logout" }).then(() => { router.push("/"); router.refresh(); })}
          >
            Sign out
          </button>
        </Card>
      </div>
    </div>
  );
}
