import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { BlushLogo } from "@/components/blush/logo";
import { waLink, waNumber } from "@/lib/store/checks";
import { shopHref } from "@/lib/store/nav";

type Contact = { email: string | null; phone: string | null; address: string | null };

const HELP = [
  { href: "/order", label: "Track your order" },
  { href: "/delivery", label: "Delivery & cash on delivery" },
  { href: "/returns", label: "Returns & replacement" },
  { href: "/contact", label: "Contact us" },
];

const heading = "text-sm font-extrabold tracking-wide text-white";
const link = "text-white/75 transition-all duration-200 hover:translate-x-0.5 hover:text-white";

/** The blush shop's footer: a wavy top edge, the departments, help links and the shop's contact details. */
export function BlushFooter({ name, depts, contact }: { name: string; depts: string[]; contact: Contact }) {
  const hasContact = Boolean(contact.phone || contact.email || contact.address);
  const whatsapp = waNumber(contact.phone);
  return (
    <footer className="relative mt-20 text-white max-md:pb-24">
      <svg aria-hidden viewBox="0 0 1440 90" preserveAspectRatio="none" className="absolute -top-[2.9rem] left-0 h-[3rem] w-full text-bl-berry md:-top-[5.6rem] md:h-[5.7rem]">
        <path fill="currentColor" d="M0 62c120-52 240-52 360-10s240 42 360-6 240-48 360-4 240 38 360-8V90H0Z" />
      </svg>
      <div className="relative overflow-hidden bg-[linear-gradient(160deg,var(--color-bl-berry),color-mix(in_oklab,var(--color-bl-berry)_70%,var(--color-brand-ink)))]">
        <span aria-hidden className="bl-sparkle bl-twinkle absolute top-10 right-[12%] text-3xl text-white/25" />
        <span aria-hidden className="bl-sparkle bl-twinkle absolute top-28 left-[8%] text-xl text-white/20" style={{ animationDelay: "1.2s" }} />
        <span aria-hidden className="bl-blob absolute -right-24 -bottom-24 size-72 bg-white/8" />
        <div className="store-wrap relative flex flex-col gap-10 py-12 md:py-14 lg:flex-row lg:justify-between">
          <div className="max-w-xs">
            <div className="text-[1.35rem] [&_.text-bl-berry]:text-white [&_svg]:fill-white [&_svg]:text-white [&_.bl-sparkle]:text-white">
              <BlushLogo name={name} />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white/80">Pretty little things for girls and teens. Pick it, order it, pay the rider when it arrives.</p>
          </div>
          <div className="grid grid-cols-2 gap-x-10 gap-y-8 sm:flex sm:gap-x-14">
            <div>
              <p className={heading}>Shop</p>
              <ul className="mt-3 grid gap-2 text-sm">
                {depts.slice(0, 7).map((dept) => <li key={dept}><Link href={shopHref({ category: dept })} className={link}>{dept}</Link></li>)}
                <li><Link href="/categories" className={`${link} font-bold`}>All categories</Link></li>
              </ul>
            </div>
            <div>
              <p className={heading}>Help</p>
              <ul className="mt-3 grid gap-2 text-sm">
                {HELP.map((item) => <li key={item.href}><Link href={item.href} className={link}>{item.label}</Link></li>)}
              </ul>
            </div>
            {hasContact && (
              <div className="col-span-2">
                <p className={heading}>Say hello</p>
                <address className="mt-3 grid gap-2.5 text-sm not-italic">
                  {whatsapp && <a href={waLink(whatsapp, "Assalam o alaikum, I have a question.")} target="_blank" rel="noreferrer" className={`${link} flex items-start gap-2.5`}><MessageCircle aria-hidden className="mt-0.5 size-4 shrink-0" /><span>WhatsApp us</span></a>}
                  {contact.phone && <a href={`tel:${contact.phone.replace(/[^0-9+]/g, "")}`} className={`${link} flex items-start gap-2.5`}><Phone aria-hidden className="mt-0.5 size-4 shrink-0" /><span>{contact.phone}</span></a>}
                  {contact.email && <a href={`mailto:${contact.email}`} className={`${link} flex items-start gap-2.5`}><Mail aria-hidden className="mt-0.5 size-4 shrink-0" /><span className="break-all">{contact.email}</span></a>}
                  {contact.address && <span className="flex items-start gap-2.5 text-white/75"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0" /><span className="max-w-xs whitespace-pre-line">{contact.address}</span></span>}
                </address>
              </div>
            )}
          </div>
        </div>
        <div className="relative border-t border-white/15">
          <ul className="store-wrap flex flex-wrap gap-x-6 gap-y-2 py-4 text-[13px] text-white/65">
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
