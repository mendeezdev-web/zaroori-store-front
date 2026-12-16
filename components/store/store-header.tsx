"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu, Search, ShoppingBag, UserRound } from "lucide-react";

import { Wordmark } from "@/components/brand/logo";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cartCount, openCart, subscribeCart } from "@/lib/store/cart";
import type { MenuItem } from "@/lib/store/content";
import { NAV } from "@/lib/store/nav";
import { cn } from "@/lib/utils";

const iconButton = "relative grid size-10 shrink-0 place-items-center rounded-full text-brand-ink transition-colors outline-none hover:bg-brand-ink/6 focus-visible:ring-3 focus-visible:ring-ring/20";

function isCurrent(pathname: string, href: string) {
  // A link into the shop with a filter on it is one of several to the same page, so none of them is marked.
  if (href.includes("?")) return false;
  const path = href;
  if (!path.startsWith("/")) return false;
  return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`);
}

function SearchBox({ className, autoFocus, id, hint }: { className?: string; autoFocus?: boolean; id: string; hint: string }) {
  return (
    <form action="/shop" role="search" className={cn("relative", className)}>
      <input
        id={id}
        type="search"
        name="q"
        placeholder={hint}
        aria-label="Search the shop"
        autoFocus={autoFocus}
        enterKeyHint="search"
        className="h-11 w-full rounded-full border-[1.5px] border-brand-ink bg-white px-4.5 text-sm transition-shadow outline-none placeholder:text-brand-ink/45 focus:ring-3 focus:ring-ring/15"
      />
    </form>
  );
}

export function StoreHeader({ announcement, name, menu = [], count = 0 }: { announcement: string; name: string; menu?: MenuItem[]; count?: number }) {
  // The menu set in the dashboard, or the built-in links when none has been set.
  const links: readonly MenuItem[] = menu.length > 0 ? menu : NAV;
  const inCart = useSyncExternalStore(subscribeCart, cartCount, () => 0);
  const hint = count > 1 ? `Search ${count} essentials` : "Search";
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Moving to another page shuts the menu and the phone search.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- both panels have to shut when the page underneath changes
  useEffect(() => { setOpen(false); setSearching(false); }, [pathname]);

  // On the cart and checkout pages the full cart is already on screen, so the bag is a plain link there.
  const cartIsPage = pathname === "/cart" || pathname.startsWith("/checkout");
  const cartLabel = inCart ? `Cart, ${inCart} items` : "Cart";
  const cartClass = "relative inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-brand-yellow px-3.5 text-sm font-bold text-brand-ink transition outline-none hover:brightness-95 focus-visible:ring-3 focus-visible:ring-ring/25 sm:px-4.5";
  const bag = (
    <>
      <ShoppingBag aria-hidden className="size-4.5" />
      <span className="tabular-nums"><span className="max-sm:sr-only">Cart </span>({inCart > 99 ? "99+" : inCart})</span>
    </>
  );
  const wordmark = name.trim().toLowerCase() === "zaroori" ? <Wordmark /> : <span className="font-serif">{name}</span>;

  return (
    <header className={cn("sticky top-0 z-30 bg-white transition-shadow duration-200", scrolled ? "shadow-[0_1px_0_rgb(23_22_27/0.08),0_8px_24px_-16px_rgb(23_22_27/0.25)]" : "shadow-[0_1px_0_rgb(23_22_27/0.08)]")}>
      {announcement.trim() !== "" && (
        <div className="bg-brand-ink text-center text-xs font-bold text-brand-yellow">
          <p className="store-wrap py-2">{announcement}</p>
        </div>
      )}
      <div className="store-wrap flex h-[4.25rem] items-center gap-1 md:gap-2">
        <button type="button" className={cn(iconButton, "-ml-2 lg:hidden")} aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu className="size-5" />
        </button>
        <Link href="/" className="mr-auto rounded-md text-[1.75rem] leading-none outline-none focus-visible:ring-3 focus-visible:ring-ring/20 lg:mr-5">
          {wordmark}
        </Link>
        <nav aria-label="Main" className="hidden min-w-0 items-center overflow-hidden text-sm font-bold lg:flex">
          {links.map((item) => {
            const current = isCurrent(pathname, item.href);
            return (
              <Link
                key={`${item.href}-${item.label}`}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn("rounded-full px-2.5 py-2 whitespace-nowrap decoration-brand-yellow decoration-[3px] underline-offset-[6px] outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/20", current && "underline")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <SearchBox id="header-search" hint={hint} className="ml-auto hidden w-56 md:block xl:w-64 min-[1600px]:w-80" />
        <button type="button" className={cn(iconButton, "md:hidden")} aria-label="Search" aria-expanded={searching} onClick={() => setSearching((v) => !v)}>
          <Search className="size-5" />
        </button>
        <Link href="/account" aria-label="Your account" className={iconButton}>
          <UserRound className="size-5" />
        </Link>
        {cartIsPage ? (
          <Link href="/cart" aria-label={cartLabel} className={cartClass}>{bag}</Link>
        ) : (
          <button type="button" aria-label={cartLabel} className={cartClass} onClick={openCart}>{bag}</button>
        )}
      </div>
      {searching && (
        <div className="store-wrap pb-3 md:hidden">
          <SearchBox id="header-search-small" hint={hint} autoFocus />
        </div>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="gap-0 p-0">
          <SheetHeader className="border-b border-brand-ink/8 px-5 py-4">
            <SheetTitle className="text-2xl leading-none">
              {wordmark}
            </SheetTitle>
            <SheetDescription className="sr-only">Menu</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            <SearchBox id="menu-search" hint={hint} />
            <nav aria-label="Main" className="mt-4 grid">
              {links.map((item) => {
                const current = isCurrent(pathname, item.href);
                return (
                  <Link
                    key={`${item.href}-${item.label}`}
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                    className="flex items-center justify-between border-b border-brand-ink/8 py-3.5 font-serif text-xl last:border-0"
                    onClick={() => setOpen(false)}
                  >
                    <span className={current ? "underline decoration-brand-yellow decoration-[3px] underline-offset-[6px]" : undefined}>{item.label}</span>
                    <ChevronRight aria-hidden className="size-4 text-brand-ink/30 rtl:rotate-180" />
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-brand-ink/8 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-sm font-medium">
            <Link href="/account" className="flex h-11 items-center justify-center gap-2 rounded-full bg-brand-ink/6" onClick={() => setOpen(false)}>
              <UserRound aria-hidden className="size-4" />
              <span>Your account</span>
            </Link>
            <Link href="/order" className="flex h-11 items-center justify-center rounded-full bg-brand-ink/6" onClick={() => setOpen(false)}>
              Check an order
            </Link>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
