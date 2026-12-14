import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, PackageCheck, Search, Tag, Truck, Wallet, Warehouse } from "lucide-react";

import { Price } from "@/components/store/price";
import { ProductCard, ProductGrid, ProductMedia } from "@/components/store/product-card";
import { buttonVariants } from "@/components/ui/button";
import type { StoreCategory, StoreProduct, StoreSale } from "@/lib/server/store-catalog";
import { PlainText } from "@/components/store/plain-text";
import { CATEGORY_PHOTO } from "@/lib/store/category-photos";
import { blockKey, type HomeBlock, type HomeConfig, type HomeSection } from "@/lib/store/extras";
import { shopHref } from "@/lib/store/nav";
import { cn } from "@/lib/utils";

const SECTION = "store-wrap mt-14 md:mt-20";

/** A section's title on the left and its "see all" link on the right. */
function SectionHead({ title, href, label }: { title: string; href?: string; label?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="font-serif text-[1.7rem] leading-tight tracking-tight md:text-4xl">{title}</h2>
      {href && label && (
        <Link href={href} className="group/more inline-flex shrink-0 items-center gap-1.5 pb-1 text-sm font-medium">
          <span className="text-link">{label}</span>
          <ArrowRight aria-hidden className="size-4 transition-transform group-hover/more:translate-x-0.5 rtl:rotate-180" />
        </Link>
      )}
    </div>
  );
}

/** A block the owner added in the dashboard: a picture banner, a piece of text or a video. Draws nothing until it is filled in. */
function OwnBlock({ block }: { block: HomeBlock }) {
  if (block.kind === "image") {
    if (!block.image) return null;
    const src = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/sku-photos/${block.image}`;
    const picture = (
      <span className="group/banner relative block overflow-hidden rounded-[1.75rem] bg-brand-ink/5">
        <img src={src} alt={block.title || ""} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-700 group-hover/banner:scale-[1.02] sm:aspect-[5/2]" />
        {block.title && (
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-5 pt-20 pb-5 font-serif text-2xl tracking-tight text-white md:px-10 md:pb-9 md:text-4xl">{block.title}</span>
        )}
      </span>
    );
    return <section className={SECTION}>{block.href ? <Link href={block.href} className="block">{picture}</Link> : picture}</section>;
  }
  if (block.kind === "video") {
    if (!block.video) return null;
    return (
      <section className={SECTION}>
        {block.title && <div className="mb-6"><SectionHead title={block.title} /></div>}
        <div className="overflow-hidden rounded-[1.75rem] bg-brand-ink">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${block.video}`}
            title={block.title || "Video"}
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            className="aspect-video w-full"
          />
        </div>
      </section>
    );
  }
  if (!block.body.trim()) return null;
  return <TextPanel title={block.title} body={block.body} />;
}

function TextPanel({ title, body }: { title: string; body: string }) {
  return (
    <section className={SECTION}>
      <div className="panel grid gap-5 p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-12 md:p-12">
        {title ? <h2 className="font-serif text-[1.7rem] leading-tight tracking-tight md:text-4xl">{title}</h2> : <span aria-hidden className="hidden md:block" />}
        <div className="max-w-2xl"><PlainText body={body} /></div>
      </div>
    </section>
  );
}

const SERVICES = [
  { icon: Tag, title: "Plain prices", body: "What you see is the rupee price." },
  { icon: PackageCheck, title: "Live stock", body: "The card says when a piece is gone." },
  { icon: Wallet, title: "Wallet or card", body: "JazzCash, EasyPaisa, or card." },
  { icon: Truck, title: "Packed to your door", body: "Name, phone, and an address." },
];

const STEPS = [
  { n: "01", title: "Pick a piece", body: "Search, or open a department. The price on the card is the price at checkout." },
  { n: "02", title: "Leave a number", body: "Name, phone, and address. You pay the rider in cash when it arrives." },
  { n: "03", title: "We pack it", body: "Stock comes off the shelf when the order is placed. We use your phone if we need you." },
];

const NOTES = [
  { icon: Wallet, title: "Rupee prices", body: "The price on the card is the price you pay. No hidden fee on the product." },
  { icon: Warehouse, title: "What is on the shelf", body: "Stock comes off when an order is placed, and the card says when it is gone." },
  { icon: Truck, title: "Order by phone", body: "Leave a number at checkout. You pay the rider in cash when it arrives." },
];

export function HomeLanding({ products, categories, sales, home, collection }: {
  products: StoreProduct[];
  categories: StoreCategory[];
  /** The sales running now, soonest to end first. */
  sales: StoreSale[];
  /** What the home page shows and in what order, set in the dashboard under Online Store, Theme. */
  home: HomeConfig;
  collection: { slug: string; title: string; products: StoreProduct[] } | null;
}) {
  const featured = products[0];
  const promos = products.slice(1, 3);
  const onSale = products.filter((product) => product.compare_at != null).slice(0, 8);
  const endsOn = (sale: StoreSale) => new Date(sale.ends_at).toLocaleDateString("en-PK", { day: "numeric", month: "long", timeZone: "Asia/Karachi" });
  const photoFor = (category: StoreCategory) => CATEGORY_PHOTO[category.name] ?? products.find((product) => product.category === category.name)?.image_url;

  const hero = (
    <section className="store-wrap pt-4 md:pt-6">
      <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-brand-ink">
        <img src="/landing/hero-home.jpg" alt="" fetchPriority="high" className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-ink/85 via-brand-ink/30 to-brand-ink/5" />
        <div className="flex min-h-[30rem] flex-col justify-end p-5 sm:p-8 md:min-h-[36rem] md:p-12 min-[2200px]:min-h-[44rem]">
          <p className="text-[11px] font-medium tracking-[0.18em] text-white/75 uppercase">{home.eyebrow}</p>
          <h1 className="mt-3 max-w-[13ch] font-serif text-[2.6rem] leading-[0.98] tracking-tight text-white sm:text-6xl md:text-7xl">{home.title}</h1>
          <form action="/shop" role="search" className="mt-6 flex max-w-xl items-center gap-1 rounded-full bg-white p-1.5 shadow-lift">
            <Search aria-hidden className="ms-3.5 size-4.5 shrink-0 text-brand-ink/40" />
            <input name="q" type="search" placeholder="Search the market" aria-label="Search products" enterKeyHint="search" className="h-11 min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-brand-ink/40" />
            <button type="submit" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>Search</button>
          </form>
          {categories.length > 0 && (
            <ul className="scroll-row -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
              {categories.slice(0, 6).map((category) => (
                <li key={category.name} className="shrink-0">
                  <Link href={shopHref({ category: category.name })} className="inline-flex h-9 items-center rounded-full border border-white/25 bg-white/10 px-3.5 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-brand-ink">
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );

  const blocks: Record<HomeSection, ReactNode> = {
    services: (
      <section className="store-wrap mt-4">
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-brand-ink/8 ring-1 ring-brand-ink/8 lg:grid-cols-4">
          {SERVICES.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex flex-col gap-3 bg-white p-4 sm:flex-row sm:items-center md:p-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-yellow text-brand-ink"><Icon aria-hidden className="size-[18px]" /></span>
                <span>
                  <span className="block text-sm font-semibold tracking-tight">{item.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-brand-ink/55">{item.body}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    ),
    sale: (sales.length > 0 || onSale.length > 0) && (
      <section className={SECTION}>
        <SectionHead title="On sale" href="/sale" label="All sales" />
        {sales.length > 0 && (
          <ul className={cn("mt-6 grid gap-3 md:mt-8 md:gap-4", sales.length > 1 && "sm:grid-cols-2")}>
            {sales.slice(0, 4).map((sale) => (
              <li key={sale.slug}>
                <Link
                  href={`/sale/${sale.slug}`}
                  className="group relative flex h-full min-h-40 flex-col overflow-hidden rounded-3xl bg-brand-ink p-6 text-white outline-none transition-shadow duration-300 hover:shadow-xl hover:shadow-brand-ink/15 focus-visible:ring-3 focus-visible:ring-ring/25 md:p-8"
                >
                  <span aria-hidden className="absolute -end-10 -top-10 size-36 rounded-full bg-brand-yellow/90 transition-transform duration-700 ease-out group-hover:scale-110" />
                  <p className="relative max-w-[78%] font-serif text-2xl leading-tight tracking-tight text-balance md:text-3xl">{sale.title}</p>
                  {sale.blurb && <p className="relative mt-2 max-w-md text-sm leading-relaxed text-white/70">{sale.blurb}</p>}
                  <p className="relative mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-6 text-sm">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <span className="underline decoration-brand-yellow decoration-2 underline-offset-4">Open this sale</span>
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
                    </span>
                    <span className="text-white/60">Ends {endsOn(sale)}</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {onSale.length > 0 && <ProductGrid products={onSale} className="mt-6 md:mt-8" />}
      </section>
    ),
    departments: categories.length > 0 && (
      <section className={SECTION}>
        <SectionHead title="Departments" href="/categories" label="All departments" />
        <div className="mt-6 grid grid-cols-2 gap-3 md:mt-8 md:gap-4 lg:grid-cols-4">
          {categories.map((category) => {
            const photo = photoFor(category);
            return (
              <Link key={category.name} href={shopHref({ category: category.name })} className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[1.5rem] bg-brand-ink/5 p-4 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:p-5 lg:aspect-[3/4]">
                {photo && <img src={photo} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition duration-700 ease-out group-hover:scale-105" />}
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-ink/80 via-brand-ink/10 to-transparent" />
                <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/15 backdrop-blur-sm transition group-hover:bg-brand-yellow group-hover:text-brand-ink">
                  <ArrowUpRight aria-hidden className="size-4" />
                </span>
                <span className="font-serif text-xl leading-tight tracking-tight sm:text-2xl">{category.name}</span>
                <span className="mt-1 text-[13px] text-white/75">{category.count} products</span>
              </Link>
            );
          })}
        </div>
      </section>
    ),
    window: featured && (
      <section className={SECTION}>
        <SectionHead title="In the window" />
        <div className="mt-6 grid overflow-hidden rounded-[1.75rem] bg-brand-ink text-white md:mt-8 md:grid-cols-2">
          <Link href={`/shop/${encodeURIComponent(featured.code)}`} className="group block overflow-hidden" tabIndex={-1} aria-hidden>
            <ProductMedia product={featured} className="aspect-[4/3] md:aspect-auto md:h-full md:min-h-[28rem]" imageClassName="transition duration-700 ease-out group-hover:scale-[1.03]" />
          </Link>
          <div className="flex flex-col justify-center px-6 py-9 md:px-12 md:py-14">
            <p className="text-[11px] font-medium tracking-[0.18em] text-white/55 uppercase">{featured.category}</p>
            <h3 className="mt-3 font-serif text-3xl leading-[1.05] tracking-tight md:text-5xl">{featured.name}</h3>
            <Price amount={featured.sell_price} compare={featured.compare_at} tone="paper" className="mt-4 block font-serif text-2xl md:text-3xl" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
              {featured.stock_qty > 0 ? `${featured.stock_qty} on the shelf.` : "Out of stock for now."} Ships after the order is placed.
            </p>
            <Link href={`/shop/${encodeURIComponent(featured.code)}`} className={cn(buttonVariants({ variant: "brand", size: "lg" }), "mt-7 w-fit")}>
              View this piece
              <ArrowRight aria-hidden className="rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </section>
    ),
    promos: promos.length > 0 && (
      <section className="store-wrap mt-4 grid gap-3 sm:grid-cols-2 md:gap-4">
        {promos.map((product) => (
          <Link key={product.code} href={`/shop/${encodeURIComponent(product.code)}`} className="group relative block aspect-[4/3] overflow-hidden rounded-[1.75rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:aspect-[5/4] lg:aspect-[16/10]">
            <ProductMedia product={product} className="absolute inset-0" imageClassName="transition duration-700 ease-out group-hover:scale-105" />
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-brand-ink/85 to-transparent p-5 pt-20 text-white md:p-7 md:pt-24">
              <span className="min-w-0">
                <span className="text-[11px] font-medium tracking-[0.16em] text-white/75 uppercase">{product.category}</span>
                <span className="mt-1 block font-serif text-2xl leading-tight tracking-tight md:text-3xl">{product.name}</span>
                <Price amount={product.sell_price} compare={product.compare_at} tone="paper" className="mt-1.5 block text-sm" />
              </span>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-brand-ink transition group-hover:bg-brand-yellow">
                <ArrowUpRight aria-hidden className="size-4.5" />
              </span>
            </span>
          </Link>
        ))}
      </section>
    ),
    collection: collection && collection.products.length > 0 && (
      <section className={SECTION}>
        <SectionHead title={collection.title} href={`/collections/${collection.slug}`} label="See all" />
        <ProductGrid products={collection.products.slice(0, 8)} className="mt-6 md:mt-8" />
      </section>
    ),
    by_department: categories.map((category) => {
      const items = products.filter((product) => product.category === category.name);
      if (items.length === 0) return null;
      const photo = photoFor(category);
      return (
        <section key={category.name} className={SECTION}>
          <SectionHead title={category.name} href={shopHref({ category: category.name })} label="See all" />
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:mt-8 md:grid-cols-3 lg:grid-cols-4 min-[2200px]:grid-cols-6">
            {/* The department's own tile leads the row, so a department with two products still fills it. */}
            <Link href={shopHref({ category: category.name })} className="group relative isolate col-span-2 flex min-h-36 flex-col justify-end overflow-hidden rounded-[1.25rem] bg-brand-ink p-5 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/30 md:col-span-1 md:min-h-0">
              {photo && <img src={photo} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition duration-700 ease-out group-hover:scale-105" />}
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-ink/85 via-brand-ink/25 to-brand-ink/5" />
              <span className="text-[11px] font-medium tracking-[0.16em] text-white/70 uppercase">{category.count} products</span>
              <span className="mt-1 font-serif text-2xl leading-tight tracking-tight">{category.name}</span>
              <span className="mt-4 inline-flex h-9 w-fit items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-medium text-brand-ink transition-colors group-hover:bg-brand-yellow">
                Shop {category.name}
                <ArrowRight aria-hidden className="size-3.5 rtl:rotate-180" />
              </span>
            </Link>
            {items.map((product) => (
              <ProductCard key={product.code} product={product} />
            ))}
          </div>
        </section>
      );
    }),
    all_products: (
      <section className={SECTION}>
        <SectionHead title="On the floor" href="/shop" label="Shop all" />
        {products.length === 0 ? (
          <p className="mt-4 text-sm text-brand-ink/60">No products in the catalog yet. Add a SKU in the dashboard and it shows here.</p>
        ) : (
          <ProductGrid products={products} className="mt-6 md:mt-8" />
        )}
      </section>
    ),
    text: home.textBody.trim() !== "" && <TextPanel title={home.textTitle} body={home.textBody} />,
    steps: (
      <section className={SECTION}>
        <SectionHead title="How an order starts" href="/delivery" label="Delivery" />
        <ol className="mt-6 grid gap-3 md:mt-8 md:grid-cols-3 md:gap-4">
          {STEPS.map((step) => (
            <li key={step.n} className="panel relative p-6 md:p-7">
              <p className="font-serif text-4xl leading-none tracking-tight text-brand-ink/15">{step.n}</p>
              <h3 className="mt-5 font-serif text-xl tracking-tight">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-brand-ink/60">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    ),
    cta: (
      <section className={SECTION}>
        <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-brand-ink">
          <img src="/landing/hero-home.jpg" alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-ink/85 via-brand-ink/55 to-brand-ink/20 rtl:bg-gradient-to-l" />
          <div className="flex min-h-64 flex-col items-start justify-end p-6 text-white md:min-h-80 md:p-12">
            <h2 className="max-w-[16ch] font-serif text-3xl leading-[1.05] tracking-tight md:text-5xl">{home.ctaTitle}</h2>
            <Link href={home.ctaHref} className={cn(buttonVariants({ variant: "brand", size: "lg" }), "mt-6")}>
              {home.ctaLabel}
              <ArrowRight aria-hidden className="rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </section>
    ),
    notes: (
      <section className={cn(SECTION, "grid gap-3 md:grid-cols-3 md:gap-4")}>
        {NOTES.map((note) => {
          const Icon = note.icon;
          return (
            <div key={note.title} className="panel p-6 md:p-7">
              <span className="grid size-10 place-items-center rounded-full bg-brand-ink/5"><Icon className="size-[18px]" aria-hidden /></span>
              <h3 className="mt-5 font-serif text-xl tracking-tight">{note.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-brand-ink/60">{note.body}</p>
            </div>
          );
        })}
      </section>
    ),
  };

  return (
    <div className="pb-16 md:pb-24">
      {hero}
      {home.sections.filter((section) => section.on).map((section) => {
        const own = home.blocks.find((block) => blockKey(block.id) === section.key);
        return <Fragment key={section.key}>{own ? <OwnBlock block={own} /> : blocks[section.key as HomeSection]}</Fragment>;
      })}
    </div>
  );
}
