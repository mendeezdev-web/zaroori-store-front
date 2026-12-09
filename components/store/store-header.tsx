"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Menu, ShoppingBag, UserRound, X } from "lucide-react";

import { Wordmark } from "@/components/brand/logo";
import { cartCount, subscribeCart } from "@/lib/store/cart";
import type { MenuItem } from "@/lib/store/content";
import { NAV } from "@/lib/store/nav";

export function StoreHeader({ announcement, name, menu = [] }: { announcement: string; name: string; menu?: MenuItem[] }) {
  // The menu set in the dashboard, or the built-in links when none has been set.
  const links: readonly MenuItem[] = menu.length > 0 ? menu : NAV;
  const count = useSyncExternalStore(subscribeCart, cartCount, () => 0);
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-brand-ink/8 bg-brand-paper/90 backdrop-blur-md">
      <div className="bg-brand-ink text-center text-[11px] font-medium tracking-[0.14em] text-white uppercase">
        <p className="px-4 py-2">{announcement}</p>
      </div>
      <div className="store-wrap flex h-16 items-center gap-6">
        <button type="button" className="grid size-10 place-items-center md:hidden" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)}>
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <Link href="/" className="text-[1.65rem] leading-none" onClick={() => setOpen(false)}>
          {name.trim().toLowerCase() === "zaroori" ? <Wordmark /> : <span className="font-extrabold tracking-tight">{name}</span>}
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          {links.map((item) => (
            <Link key={`${item.href}-${item.label}`} href={item.href} className="hover:underline hover:decoration-brand-yellow hover:decoration-2 hover:underline-offset-4">
              {item.label}
            </Link>
          ))}
        </nav>
        <form action="/shop" className="ml-auto hidden md:block">
          <input
            name="q"
            placeholder="Search"
            aria-label="Search the range"
            className="h-10 w-44 rounded-full border border-transparent bg-white px-4 text-sm outline-none placeholder:text-brand-ink/35 focus:border-brand-ink min-[1600px]:w-80"
          />
        </form>
        <Link href="/account" aria-label="Your account" className="ml-auto grid size-10 place-items-center rounded-full hover:bg-white md:ml-0" onClick={() => setOpen(false)}>
          <UserRound className="size-5" />
        </Link>
        <Link href="/cart" aria-label={count ? `Cart, ${count} items` : "Cart"} className="relative grid size-10 place-items-center rounded-full hover:bg-white">
          <ShoppingBag className="size-5" />
          {count > 0 && (
            <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-brand-yellow px-1 text-[10px] leading-4 font-semibold tabular-nums">
              {count}
            </span>
          )}
        </Link>
      </div>
      {open && (
        <div className="border-t border-brand-ink/10 bg-brand-paper px-5 py-4 md:hidden">
          <form action="/shop" className="mb-4">
            <input name="q" placeholder="Search" aria-label="Search the range" className="h-11 w-full rounded-full border border-brand-ink/10 bg-white px-4 text-sm outline-none" />
          </form>
          <nav className="grid gap-1 text-lg">
            {links.map((item) => (
              <Link key={`${item.href}-${item.label}`} href={item.href} className="py-2" onClick={() => setOpen(false)}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
