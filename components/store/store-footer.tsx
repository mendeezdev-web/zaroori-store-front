import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";

import { Wordmark } from "@/components/brand/logo";
import type { MenuItem } from "@/lib/store/content";
import { NAV } from "@/lib/store/nav";
import { linkedOrigin } from "@/lib/site-url";

type Contact = { email: string | null; phone: string | null; address: string | null };

const heading = "text-[11px] font-medium tracking-[0.16em] text-white/45 uppercase";
const link = "text-white/75 transition-colors hover:text-white";

export function StoreFooter({ menu = [], contact, name = "Zaroori" }: { menu?: MenuItem[]; contact?: Contact; name?: string }) {
  const links: readonly MenuItem[] = menu.length > 0 ? menu : NAV;
  const dashboard = linkedOrigin(process.env.NEXT_PUBLIC_DASHBOARD_URL, "http://localhost:3000/home");
  const own = name.trim().toLowerCase() === "zaroori";

  return (
    <footer className="mt-auto bg-brand-ink text-white">
      <div className="store-wrap grid gap-10 py-12 sm:grid-cols-2 md:py-16 lg:grid-cols-[1.5fr_1fr_1fr_1.1fr]">
        <div>
          <div className="text-[1.75rem] leading-none">
            {own ? <Wordmark tone="white" /> : <span className="font-extrabold tracking-tight">{name}</span>}
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">Household essentials, priced in rupees, for the house you actually live in.</p>
          <ul className="mt-5 flex flex-wrap gap-1.5 text-[11px] font-medium text-white/70" aria-label="Ways to pay">
            {["JazzCash", "EasyPaisa", "Card", "Cash on delivery"].map((method) => (
              <li key={method} className="rounded-full border border-white/15 px-2.5 py-1">{method}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className={heading}>Visit</p>
          <ul className="mt-4 grid gap-2.5 text-sm">
            {links.map((item) => (
              <li key={`${item.href}-${item.label}`}>
                <Link href={item.href} className={link}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={heading}>Orders</p>
          <ul className="mt-4 grid gap-2.5 text-sm">
            <li><Link href="/cart" className={link}>Cart</Link></li>
            <li><Link href="/checkout" className={link}>Checkout</Link></li>
            <li><Link href="/delivery" className={link}>How delivery works</Link></li>
            <li><Link href="/order" className={link}>Check an order</Link></li>
            <li><Link href="/account" className={link}>Your account</Link></li>
          </ul>
        </div>
        {contact && (contact.phone || contact.email || contact.address) && (
          <div>
            <p className={heading}>Contact</p>
            <address className="mt-4 grid gap-3 text-sm not-italic">
              {contact.phone && (
                <a href={`tel:${contact.phone.replace(/[^0-9+]/g, "")}`} className={`${link} flex items-start gap-2.5`}>
                  <Phone aria-hidden className="mt-0.5 size-4 shrink-0 text-white/45" />
                  <span>{contact.phone}</span>
                </a>
              )}
              {contact.email && (
                <a href={`mailto:${contact.email}`} className={`${link} flex items-start gap-2.5`}>
                  <Mail aria-hidden className="mt-0.5 size-4 shrink-0 text-white/45" />
                  <span className="break-all">{contact.email}</span>
                </a>
              )}
              {contact.address && (
                <span className="flex items-start gap-2.5 text-white/75">
                  <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-white/45" />
                  <span className="max-w-xs whitespace-pre-line">{contact.address}</span>
                </span>
              )}
            </address>
          </div>
        )}
      </div>
      <div className="border-t border-white/10">
        <div className="store-wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 text-[13px] text-white/50">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li><Link href="/privacy" className="transition-colors hover:text-white">Privacy</Link></li>
            <li><Link href="/terms" className="transition-colors hover:text-white">Terms</Link></li>
            <li><Link href="/returns" className="transition-colors hover:text-white">Returns</Link></li>
          </ul>
          {dashboard && <a href={dashboard} className="transition-colors hover:text-white">Team</a>}
        </div>
      </div>
    </footer>
  );
}
