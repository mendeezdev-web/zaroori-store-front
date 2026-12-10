"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Heart, LogOut, MapPin, Package, Plus, Trash2, UserRound, type LucideIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { accountPost } from "@/lib/store/account-client";
import { rupees } from "@/lib/store/money";
import { cn } from "@/lib/utils";

export type AccountOrder = { number: string; status: string; paid: boolean; total: number; on: string; items: string[] };
type Address = { id: string; label: string; name: string; phone: string; address: string; city: string };
type Wish = { code: string; name: string; price: number; inStock: boolean };

const STATUS: Record<string, string> = { placed: "Placed", packed: "Packed", delivered: "Delivered", cancelled: "Cancelled" };
const STATUS_TONE: Record<string, string> = { delivered: "bg-success/10 text-success", cancelled: "bg-destructive/10 text-destructive" };
const input = cn(fieldClass, "font-normal");
const label = "grid gap-1.5 text-sm font-medium";
const dark = buttonVariants({ variant: "default", size: "default" });
const light = buttonVariants({ variant: "outline", size: "default" });
const pill = "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap";
const errorText = "text-sm text-destructive";
const remove = cn(buttonVariants({ variant: "ghost", size: "sm" }), "shrink-0 text-brand-ink/65 hover:text-destructive");

function Card({ title, icon: Icon, count, className, children }: { title: string; icon: LucideIcon; count?: number; className?: string; children: ReactNode }) {
  return (
    <section className={cn("panel p-5 sm:p-7", className)}>
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-ink/5">
          <Icon className="size-[18px]" />
        </span>
        <h2 className="font-serif text-2xl tracking-tight">{title}</h2>
        {count != null && count > 0 && <span className={cn(pill, "ms-auto bg-brand-ink/6 tabular-nums")}>{count}</span>}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Empty({ icon: Icon, children, action }: { icon: LucideIcon; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-brand-paper px-5 py-8 text-center">
      <span aria-hidden className="grid size-12 place-items-center rounded-full bg-white ring-1 ring-brand-ink/8">
        <Icon className="size-5 text-brand-ink/60" />
      </span>
      <p className="mt-3 max-w-xs text-sm leading-relaxed text-brand-ink/65">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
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
    <div className="mt-10 grid gap-6">
      <section className="panel flex flex-wrap items-center justify-between gap-4 p-5 sm:px-7">
        <div className="flex min-w-0 items-center gap-4">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-yellow font-serif text-xl text-brand-ink">
            {account.name.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium">{account.name}</p>
            <p className="truncate text-sm text-brand-ink/60">
              <span dir="ltr">{account.phone}</span>
              {account.email && <> · {account.email}</>}
            </p>
          </div>
        </div>
        <button
          type="button"
          className={light}
          onClick={() => void accountPost({ action: "logout" }).then(() => { router.push("/"); router.refresh(); })}
        >
          <LogOut aria-hidden className="rtl:rotate-180" />
          Sign out
        </button>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-6">
          <Card title="Your orders" icon={Package} count={orders.length}>
            {orders.length === 0 ? (
              <Empty icon={Package} action={<Link href="/shop" className={dark}>Browse the shop</Link>}>
                No orders in this account yet. Orders you place while signed in show here.
              </Empty>
            ) : (
              <ul className="grid gap-3">
                {orders.map((order) => (
                  <li key={order.number} className="rounded-2xl p-4 ring-1 ring-brand-ink/8">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <Link href={`/order?number=${encodeURIComponent(order.number)}`} className="text-link font-medium">{order.number}</Link>
                        <span className={cn(pill, STATUS_TONE[order.status] ?? "bg-brand-ink/6 text-brand-ink")}>{STATUS[order.status] ?? order.status}</span>
                      </div>
                      <span className="font-medium tabular-nums">{rupees(order.total)}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-brand-ink/55">{order.on} · {order.paid ? "Paid" : "Payment not confirmed yet"}</p>
                    <p className="mt-3 border-t border-brand-ink/8 pt-3 text-sm leading-relaxed text-brand-ink/70">{order.items.join(", ")}</p>
                  </li>
                ))}
              </ul>
            )}
            <form className="mt-6 grid gap-3 border-t border-brand-ink/10 pt-6" onSubmit={(e) => { const form = e.currentTarget; claim.send({ action: "claim", ...fields(e) }, () => form.reset()); }}>
              <p className="text-sm font-medium">Add an order you placed before</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={label}>Order number<input name="number" required autoComplete="off" className={input} /></label>
                <label className={label}>Phone on that order<input name="phone" required inputMode="tel" defaultValue={account.phone} className={input} /></label>
              </div>
              {claim.error && <p role="alert" className={errorText}>{claim.error}</p>}
              <div><button type="submit" disabled={claim.pending} className={light}>{claim.pending ? "Adding…" : "Add order"}</button></div>
            </form>
          </Card>

          <Card title="Your details" icon={UserRound}>
            <form className="grid gap-4" onSubmit={(e) => profile.send({ action: "profile", ...fields(e) })}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={label}>Name<input name="name" required maxLength={120} defaultValue={account.name} autoComplete="name" className={input} /></label>
                <label className={label}>
                  <span>Email <span className="font-normal text-muted-foreground">(optional)</span></span>
                  <input name="email" type="email" maxLength={120} defaultValue={account.email} autoComplete="email" className={input} />
                </label>
              </div>
              <p className="text-sm text-brand-ink/65">You sign in with {account.phone}. To change the phone, contact us.</p>
              {profile.error && <p role="alert" className={errorText}>{profile.error}</p>}
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={profile.pending} className={light}>{profile.pending ? "Saving…" : "Save details"}</button>
                {profile.done && <span role="status" className="text-sm text-success">Saved</span>}
              </div>
            </form>
            <form className="mt-6 grid gap-4 border-t border-brand-ink/10 pt-6" onSubmit={(e) => { const form = e.currentTarget; password.send({ action: "password", ...fields(e) }, () => form.reset()); }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={label}>Current password<input name="current" type="password" required autoComplete="current-password" className={input} /></label>
                <label className={label}>New password<input name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className={input} /></label>
              </div>
              {password.error && <p role="alert" className={errorText}>{password.error}</p>}
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={password.pending} className={light}>{password.pending ? "Saving…" : "Change password"}</button>
                {password.done && <span role="status" className="text-sm text-success">Changed. Other devices were signed out.</span>}
              </div>
            </form>
          </Card>
        </div>

        <div className="grid min-w-0 gap-6">
          <Card title="Wishlist" icon={Heart} count={wishlist.length}>
            {wishlist.length === 0 ? (
              <Empty icon={Heart} action={<Link href="/shop" className={light}>Browse the shop</Link>}>
                Nothing saved yet. Tap “Save to wishlist” on a product.
              </Empty>
            ) : (
              <ul className="grid divide-y divide-brand-ink/8 text-sm">
                {wishlist.map((item) => (
                  <li key={item.code} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-paper">
                      <Heart className="size-4 text-brand-ink/45" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <Link href={`/shop/${encodeURIComponent(item.code)}`} className="text-link font-medium">{item.name}</Link>
                      <span className="mt-1 block text-xs text-brand-ink/55">
                        <span className="tabular-nums">{rupees(item.price)}</span> · <span className={item.inStock ? "text-success" : "text-destructive"}>{item.inStock ? "In stock" : "Out of stock"}</span>
                      </span>
                    </span>
                    <button type="button" disabled={wish.pending} className={remove} onClick={() => wish.send({ action: "wishlist", code: item.code, on: false })}>Remove</button>
                  </li>
                ))}
              </ul>
            )}
            {wish.error && <p role="alert" className={cn(errorText, "mt-3")}>{wish.error}</p>}
          </Card>

          <Card title="Addresses" icon={MapPin} count={addresses.length}>
            {addresses.length === 0 && !adding && <Empty icon={MapPin}>No saved address. Save one to fill in checkout with a tap.</Empty>}
            <ul className="grid gap-3 text-sm">
              {addresses.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 rounded-2xl bg-brand-paper p-4">
                  <span className="min-w-0">
                    <span className={cn(pill, "bg-white ring-1 ring-brand-ink/8")}>{item.label}</span>
                    <span className="mt-2 block font-medium">{item.name} · {item.phone}</span>
                    <span className="mt-0.5 block leading-relaxed text-brand-ink/70">{item.address}{item.city ? `, ${item.city}` : ""}</span>
                  </span>
                  <button type="button" disabled={address.pending} className={remove} aria-label={`Remove the ${item.label} address`} onClick={() => address.send({ action: "address-delete", id: item.id })}>
                    <Trash2 aria-hidden />
                    Remove
                  </button>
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
                <label className={label}>Address<textarea name="address" required minLength={4} maxLength={500} rows={3} autoComplete="street-address" className={cn(input, "h-auto py-3 leading-relaxed")} /></label>
                {address.error && <p role="alert" className={errorText}>{address.error}</p>}
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={address.pending} className={dark}>{address.pending ? "Saving…" : "Save address"}</button>
                  <button type="button" className={light} onClick={() => setAdding(false)}>Cancel</button>
                </div>
              </form>
            ) : (
              <button type="button" className={cn(light, "mt-4")} onClick={() => setAdding(true)}>
                <Plus aria-hidden />
                Add an address
              </button>
            )}
            {!adding && address.error && <p role="alert" className={cn(errorText, "mt-3")}>{address.error}</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
