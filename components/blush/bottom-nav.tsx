"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Heart, House, LayoutGrid, ShoppingBag, UserRound } from "lucide-react";

import { cartCount, openCart, subscribeCart } from "@/lib/store/cart";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Home", icon: House },
  { href: "/categories", label: "Categories", icon: LayoutGrid },
  { href: "/sale", label: "Sale", icon: Heart },
  { href: "/account", label: "Account", icon: UserRound },
] as const;

/** The tab bar along the bottom of a phone: home, categories, sale, account, and the bag. Hidden on wider screens and at checkout. */
export function BlushBottomNav() {
  const pathname = usePathname();
  const inCart = useSyncExternalStore(subscribeCart, cartCount, () => 0);
  if (pathname.startsWith("/checkout")) return null;
  const current = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const item = "relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10.5px] font-extrabold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/30";
  return (
    <nav aria-label="Quick links" className="bl-glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-center rounded-[1.6rem] px-1.5 py-1 shadow-[0_18px_40px_-14px_rgb(181_21_90/0.55)] ring-1 ring-brand-yellow/20 md:hidden">
      {TABS.slice(0, 2).map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={current(tab.href) ? "page" : undefined} className={cn(item, current(tab.href) ? "text-bl-berry" : "text-brand-ink/60")}>
          <tab.icon aria-hidden className={cn("size-5 transition-transform duration-300", current(tab.href) && "-translate-y-0.5 scale-110")} />
          {tab.label}
          {current(tab.href) && <span aria-hidden className="bl-pop absolute -bottom-0.5 h-1 w-5 rounded-full bg-brand-yellow" />}
        </Link>
      ))}
      <button type="button" aria-label={inCart ? `Open bag, ${inCart} items` : "Open bag"} onClick={openCart} className="relative -mt-7 grid size-14 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-brand-yellow),color-mix(in_oklab,var(--color-brand-yellow)_55%,#ff8a5c))] text-white shadow-[0_14px_24px_-10px_var(--color-brand-yellow)] outline-none ring-4 ring-white transition-transform duration-200 active:scale-95 focus-visible:ring-ring/50">
        <ShoppingBag aria-hidden className="size-6" />
        {inCart > 0 && <span key={inCart} className="bl-pop absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-brand-ink px-1 text-[11px] leading-5 font-extrabold text-white tabular-nums">{inCart > 99 ? "99+" : inCart}</span>}
      </button>
      {TABS.slice(2).map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={current(tab.href) ? "page" : undefined} className={cn(item, current(tab.href) ? "text-bl-berry" : "text-brand-ink/60")}>
          <tab.icon aria-hidden className={cn("size-5 transition-transform duration-300", current(tab.href) && "-translate-y-0.5 scale-110")} />
          {tab.label}
          {current(tab.href) && <span aria-hidden className="bl-pop absolute -bottom-0.5 h-1 w-5 rounded-full bg-brand-yellow" />}
        </Link>
      ))}
    </nav>
  );
}
