"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight, LayoutGrid, Menu, Search, ShoppingBag, UserRound } from "lucide-react";

import { DeptGlyph } from "@/components/blush/art";
import { BlushLogo } from "@/components/blush/logo";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cartCount, openCart, subscribeCart } from "@/lib/store/cart";
import { deptOf } from "@/lib/store/blush";
import { shopHref } from "@/lib/store/nav";
import { cn } from "@/lib/utils";

type Dept = { name: string; count: number };

const IDEAS = ["claw clips", "sheet masks", "scrunchies", "gel pens", "makeup brushes", "bracelets", "lip balm", "hair rollers"];

function SearchBox({ id, className, autoFocus }: { id: string; className?: string; autoFocus?: boolean }) {
  const [index, setIndex] = useState(0);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setIndex((n) => (n + 1) % IDEAS.length), 2600);
    return () => clearInterval(timer);
  }, []);
  return (
    <form action="/shop" role="search" className={cn("group/search relative", className)}>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-bl-berry transition-transform duration-300 group-focus-within/search:scale-110" />
      <input
        id={id}
        type="search"
        name="q"
        autoFocus={autoFocus}
        enterKeyHint="search"
        aria-label="Search the shop"
        placeholder={focused ? "Search the shop" : `Search “${IDEAS[index]}”`}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="h-11 w-full rounded-full border-0 bg-white pr-4 pl-11 text-sm font-medium text-brand-ink shadow-[inset_0_0_0_2px_rgb(255_95_162/0.28),0_8px_20px_-14px_rgb(181_21_90/0.5)] outline-none transition-shadow placeholder:text-brand-ink/45 focus:shadow-[inset_0_0_0_2px_var(--color-brand-yellow),0_10px_24px_-12px_rgb(181_21_90/0.6)]"
      />
    </form>
  );
}

/** The blush shop's header: a sliding announcement, the logo and search, then the departments with a big category menu. */
export function BlushHeader({ name, announcement, depts, total }: { name: string; announcement: string; depts: Dept[]; total: number }) {
  const pathname = usePathname();
  const inCart = useSyncExternalStore(subscribeCart, cartCount, () => 0);
  const [menu, setMenu] = useState(false);
  const [mega, setMega] = useState(false);
  const [searching, setSearching] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bump, setBump] = useState(0);
  const last = useRef(inCart);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // A new page shuts the menu panels.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the panels have to shut when the page underneath changes
  useEffect(() => { setMenu(false); setMega(false); setSearching(false); }, [pathname]);

  // The bag jiggles when something is added to it.
  useEffect(() => {
    if (inCart > last.current) setBump((n) => n + 1);
    last.current = inCart;
  }, [inCart]);

  useEffect(() => {
    if (!mega) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMega(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mega]);

  const openMega = () => { if (closeTimer.current) clearTimeout(closeTimer.current); setMega(true); };
  const closeMega = () => { if (closeTimer.current) clearTimeout(closeTimer.current); closeTimer.current = setTimeout(() => setMega(false), 140); };

  const cartIsPage = pathname === "/cart" || pathname.startsWith("/checkout");
  const cartLabel = inCart ? `Bag, ${inCart} items` : "Bag";
  const bag = (
    <>
      <span key={bump} className={cn("inline-flex", bump > 0 && "bl-wiggle")}><ShoppingBag aria-hidden className="size-5" /></span>
      {inCart > 0 && (
        <span key={`n${inCart}`} className="bl-pop absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-brand-yellow px-1 text-[11px] leading-5 font-extrabold text-white shadow-sm tabular-nums">{inCart > 99 ? "99+" : inCart}</span>
      )}
    </>
  );
  const bagClass = "relative grid size-11 place-items-center rounded-full bg-white text-brand-ink shadow-[inset_0_0_0_2px_rgb(255_95_162/0.28)] outline-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[inset_0_0_0_2px_var(--color-brand-yellow),0_10px_20px_-10px_rgb(181_21_90/0.6)] focus-visible:ring-3 focus-visible:ring-ring/30";

  const shown = depts.filter((dept) => dept.count > 0);
  const ticker = [announcement, "Cash on delivery", "Pretty little things for girls and teens", "Easy to order, easy to love"].filter((line) => line.trim() !== "");

  return (
    <header className={cn("sticky top-0 z-40 transition-shadow duration-300", scrolled ? "shadow-[0_12px_30px_-18px_rgb(181_21_90/0.55)]" : "")}>
      <div className="overflow-hidden bg-[linear-gradient(90deg,var(--color-brand-yellow),color-mix(in_oklab,var(--color-brand-yellow)_55%,#ff8a5c),var(--color-brand-yellow))] py-1.5 text-xs font-bold text-white">
        <div className="bl-marquee" aria-label={announcement}>
          {[0, 1].map((copy) => (
            <div key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
              {[...ticker, ...ticker].map((line, index) => (
                <span key={`${copy}-${index}`} className="flex items-center whitespace-nowrap">
                  <span className="px-6">{line}</span>
                  <span aria-hidden className="bl-sparkle text-[0.8em] text-white/80" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="bl-glass border-b border-brand-yellow/15">
        <div className="store-wrap flex h-[4.1rem] items-center gap-2 md:gap-3">
          <button type="button" aria-label="Open menu" aria-expanded={menu} className="-ml-1 grid size-11 place-items-center rounded-full text-brand-ink outline-none transition-colors hover:bg-brand-yellow/10 focus-visible:ring-3 focus-visible:ring-ring/30 lg:hidden" onClick={() => setMenu(true)}>
            <Menu className="size-5.5" />
          </button>
          <Link href="/" aria-label={`${name} home`} className="mr-auto rounded-xl text-[1.15rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/30 lg:mr-2">
            <BlushLogo name={name} />
          </Link>
          <SearchBox id="blush-search" className="hidden max-w-xl flex-1 md:block" />
          <button type="button" aria-label="Search" aria-expanded={searching} className="grid size-11 place-items-center rounded-full text-brand-ink outline-none transition-colors hover:bg-brand-yellow/10 focus-visible:ring-3 focus-visible:ring-ring/30 md:hidden" onClick={() => setSearching((v) => !v)}>
            <Search className="size-5" />
          </button>
          <Link href="/account" aria-label="Your account" className={cn(bagClass, "max-sm:hidden")}>
            <UserRound aria-hidden className="size-5" />
          </Link>
          {cartIsPage ? (
            <Link href="/cart" aria-label={cartLabel} className={bagClass}>{bag}</Link>
          ) : (
            <button type="button" aria-label={cartLabel} className={bagClass} onClick={openCart}>{bag}</button>
          )}
        </div>
        {searching && <div className="store-wrap bl-in pb-3 md:hidden"><SearchBox id="blush-search-small" autoFocus /></div>}

        <nav aria-label="Departments" className="relative hidden border-t border-brand-yellow/10 lg:block" onMouseEnter={openMega} onMouseLeave={closeMega}>
          <div className="store-wrap flex h-12 items-center gap-1 text-[13px] font-extrabold">
            <button
              type="button"
              aria-expanded={mega}
              aria-controls="blush-mega"
              onClick={() => setMega((v) => !v)}
              className="mr-2 inline-flex h-9 items-center gap-2 rounded-full bg-brand-yellow px-4 text-white shadow-[0_8px_18px_-10px_var(--color-brand-yellow)] outline-none transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <LayoutGrid aria-hidden className="size-4" />
              All categories
              <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-300", mega && "rotate-180")} />
            </button>
            {shown.slice(0, 7).map((dept) => (
              <Link key={dept.name} href={shopHref({ category: dept.name })} className="group/nav relative rounded-full px-3 py-2 whitespace-nowrap text-brand-ink outline-none transition-colors hover:text-bl-berry focus-visible:ring-3 focus-visible:ring-ring/30">
                {dept.name}
                <span aria-hidden className="absolute inset-x-3 bottom-1 h-0.5 origin-left scale-x-0 rounded-full bg-brand-yellow transition-transform duration-300 group-hover/nav:scale-x-100" />
              </Link>
            ))}
            <Link href="/sale" className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-bl-berry outline-none hover:bg-brand-yellow/10 focus-visible:ring-3 focus-visible:ring-ring/30">
              <span aria-hidden className="bl-sparkle bl-twinkle" /> Sale
            </Link>
          </div>

          <div
            id="blush-mega"
            aria-hidden={!mega}
            className={cn(
              "absolute inset-x-0 top-full origin-top transition-[opacity,transform,visibility] duration-300 ease-out",
              mega ? "visible translate-y-0 scale-100 opacity-100" : "invisible -translate-y-2 scale-[0.985] opacity-0",
            )}
          >
            <div className="store-wrap pb-6">
              <div className="rounded-[2rem] bg-white p-5 shadow-[0_30px_60px_-24px_rgb(181_21_90/0.5)] ring-1 ring-brand-yellow/15">
                <div className="grid grid-cols-5 gap-3">
                  {shown.map((dept) => {
                    const meta = deptOf(dept.name);
                    return (
                      <Link
                        key={dept.name}
                        href={shopHref({ category: dept.name })}
                        tabIndex={mega ? 0 : -1}
                        className="group/tile flex items-center gap-3 rounded-2xl p-3 outline-none transition-all duration-200 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/30"
                        style={{ background: meta.tone }}
                      >
                        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white shadow-sm transition-transform duration-300 group-hover/tile:rotate-12 group-hover/tile:scale-110" style={{ color: meta.deep }}>
                          <DeptGlyph category={dept.name} className="size-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-extrabold text-brand-ink">{dept.name}</span>
                          <span className="block text-[11px] font-semibold text-brand-ink/55">{dept.count} {dept.count === 1 ? "item" : "items"}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-brand-ink/8 pt-4 text-sm">
                  <span className="font-semibold text-brand-ink/60">{total} pretty things and counting</span>
                  <Link href="/shop" tabIndex={mega ? 0 : -1} className="inline-flex items-center gap-1 font-extrabold text-bl-berry hover:underline">Shop everything <ChevronRight aria-hidden className="size-4" /></Link>
                </div>
              </div>
            </div>
          </div>
        </nav>
      </div>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="gap-0 bg-brand-paper p-0">
          <SheetHeader className="border-b border-brand-yellow/15 px-5 py-4">
            <SheetTitle className="text-xl leading-none"><BlushLogo name={name} /></SheetTitle>
            <SheetDescription className="sr-only">Menu</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            <SearchBox id="blush-menu-search" />
            <p className="eyebrow mt-6">Shop by category</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {shown.map((dept, index) => {
                const meta = deptOf(dept.name);
                return (
                  <Link key={dept.name} href={shopHref({ category: dept.name })} onClick={() => setMenu(false)} className="bl-in flex items-center gap-2.5 rounded-2xl p-2.5" style={{ background: meta.tone, "--d": `${index * 35}ms` } as React.CSSProperties}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white" style={{ color: meta.deep }}><DeptGlyph category={dept.name} className="size-4.5" /></span>
                    <span className="text-[12.5px] leading-tight font-extrabold text-brand-ink">{dept.name}</span>
                  </Link>
                );
              })}
            </div>
            <nav aria-label="More" className="mt-6 grid text-[15px] font-bold">
              {[{ href: "/shop", label: "Shop everything" }, { href: "/sale", label: "Sale" }, { href: "/order", label: "Track an order" }, { href: "/delivery", label: "Delivery & COD" }, { href: "/returns", label: "Returns" }, { href: "/contact", label: "Contact us" }].map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setMenu(false)} className="flex items-center justify-between border-b border-brand-ink/8 py-3.5 last:border-0">
                  {item.label}
                  <ChevronRight aria-hidden className="size-4 text-brand-ink/30" />
                </Link>
              ))}
            </nav>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
