import Link from "next/link";

import { Wordmark } from "@/components/brand/logo";
import { NAV } from "@/lib/store/nav";
import { linkedOrigin } from "@/lib/site-url";

export function StoreFooter() {
  const dashboard = linkedOrigin(process.env.NEXT_PUBLIC_DASHBOARD_URL, "http://localhost:3000/home");

  return (
    <footer className="mt-auto border-t border-brand-ink/10 bg-white">
      <div className="store-wrap grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="text-2xl">
            <Wordmark />
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-brand-ink/55">Household essentials, priced in rupees, for the house you actually live in.</p>
        </div>
        <div>
          <p className="text-[11px] font-medium tracking-[0.16em] text-brand-ink/40 uppercase">Visit</p>
          <ul className="mt-3 grid gap-2 text-sm">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:underline">{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[11px] font-medium tracking-[0.16em] text-brand-ink/40 uppercase">Orders</p>
          <ul className="mt-3 grid gap-2 text-sm">
            <li><Link href="/cart" className="hover:underline">Cart</Link></li>
            <li><Link href="/checkout" className="hover:underline">Checkout</Link></li>
            <li><Link href="/delivery" className="hover:underline">How delivery works</Link></li>
            <li><Link href="/order" className="hover:underline">Check an order</Link></li>
            {dashboard && (
              <li><a href={dashboard} className="text-brand-ink/50 hover:text-brand-ink">Team</a></li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-brand-ink/10">
        <ul className="store-wrap flex flex-wrap gap-x-5 gap-y-2 py-4 text-sm text-brand-ink/55">
          <li><Link href="/privacy" className="hover:text-brand-ink">Privacy</Link></li>
          <li><Link href="/terms" className="hover:text-brand-ink">Terms</Link></li>
          <li><Link href="/returns" className="hover:text-brand-ink">Returns</Link></li>
        </ul>
      </div>
    </footer>
  );
}
