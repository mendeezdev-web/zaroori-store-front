import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { Wordmark } from "@/components/brand/logo";
import type { MenuItem } from "@/lib/store/content";
import { waLink, waNumber } from "@/lib/store/checks";

type Contact = { email: string | null; phone: string | null; address: string | null };

const heading = "text-sm font-bold text-white";
const link = "text-white/70 transition-colors hover:text-white";

const HELP: MenuItem[] = [
  { href: "/order", label: "Track order" },
  { href: "/delivery", label: "Delivery & COD" },
  { href: "/returns", label: "Returns & replacement" },
  { href: "/contact", label: "Contact us" },
];

/** `shop` is the links under "Shop": the footer menu from the dashboard, or the header's own links when none is set. */
export function StoreFooter({ shop = [], contact, name = "Zaroori" }: { shop?: MenuItem[]; contact?: Contact; name?: string }) {
  const whatsapp = waNumber(contact?.phone);
  const own = name.trim().toLowerCase() === "zaroori";
  const hasContact = Boolean(contact && (contact.phone || contact.email || contact.address));

  return (
    <footer className="mt-auto bg-brand-ink text-white">
      <div className="store-wrap flex flex-col gap-10 py-12 md:py-14 lg:flex-row lg:justify-between">
        <div>
          <div className="text-[1.75rem] leading-none">
            {own ? <Wordmark tone="white" /> : <span className="font-serif">{name}</span>}
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/70">
            {own ? "Chhoti cheezain, zaroori kaam. Everyday care and home essentials at plain prices." : "Everyday essentials at plain prices."}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-10 gap-y-8 sm:flex sm:gap-x-14">
          <div>
            <p className={heading}>Shop</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {shop.map((item) => (
                <li key={`${item.href}-${item.label}`}>
                  <Link href={item.href} className={link}>{item.label}</Link>
                </li>
              ))}
              <li><Link href="/shop" className={link}>Shop all</Link></li>
            </ul>
          </div>
          <div>
            <p className={heading}>Help</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {HELP.map((item) => (
                <li key={item.href}><Link href={item.href} className={link}>{item.label}</Link></li>
              ))}
            </ul>
          </div>
          {hasContact && contact && (
            <div className="col-span-2">
              <p className={heading}>Contact</p>
              <address className="mt-3 grid gap-2.5 text-sm not-italic">
                {contact.phone && (
                  <a href={`tel:${contact.phone.replace(/[^0-9+]/g, "")}`} className={`${link} flex items-start gap-2.5`}>
                    <Phone aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-yellow" />
                    <span>{contact.phone}</span>
                  </a>
                )}
                {whatsapp && (
                  <a href={waLink(whatsapp, "Assalam o alaikum, I have a question.")} target="_blank" rel="noreferrer" className={`${link} flex items-start gap-2.5`}>
                    <MessageCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-yellow" />
                    <span>WhatsApp us</span>
                  </a>
                )}
                {contact.email && (
                  <a href={`mailto:${contact.email}`} className={`${link} flex items-start gap-2.5`}>
                    <Mail aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-yellow" />
                    <span className="break-all">{contact.email}</span>
                  </a>
                )}
                {contact.address && (
                  <span className="flex items-start gap-2.5 text-white/70">
                    <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-yellow" />
                    <span className="max-w-xs whitespace-pre-line">{contact.address}</span>
                  </span>
                )}
              </address>
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="store-wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 text-[13px] text-white/50">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li><Link href="/privacy" className="transition-colors hover:text-white">Privacy</Link></li>
            <li><Link href="/terms" className="transition-colors hover:text-white">Terms</Link></li>
            <li><Link href="/about" className="transition-colors hover:text-white">About</Link></li>
            <li><Link href="/account" className="transition-colors hover:text-white">Your account</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
