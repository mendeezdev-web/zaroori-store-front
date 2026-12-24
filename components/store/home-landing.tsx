import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Banknote, RefreshCw, Tag, Truck, Wallet, Warehouse } from "lucide-react";

import { Price } from "@/components/store/price";
import { Photo } from "@/components/store/photo";
import { ProductCard, ProductGrid, ProductMedia } from "@/components/store/product-card";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { DeliveryTerms, StoreCategory, StoreProduct, StoreSale } from "@/lib/server/store-catalog";
import { PlainText } from "@/components/store/plain-text";
import { CATEGORY_PHOTO } from "@/lib/store/category-photos";
import { blockKey, type HomeBlock, type HomeConfig, type HomeSection } from "@/lib/store/extras";
import { rupees } from "@/lib/store/money";
import { shopHref } from "@/lib/store/nav";
import { categoryOrder, isSetCategory, priceSteps, rangeHref, rangeOf, RANGES, stepHref, toneOf } from "@/lib/store/ranges";
import { cn } from "@/lib/utils";

const SECTION = "store-wrap mt-12 md:mt-16";

/** A section's title on the left and its "see all" link on the right. */
function SectionHead({ title, href, label }: { title: string; href?: string; label?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="font-serif text-[1.75rem] leading-tight md:text-[2.25rem]">{title}</h2>
      {href && label && (
        <Link href={href} className="group/more inline-flex shrink-0 items-center gap-1.5 pb-1 text-sm font-bold">
          <span className="underline decoration-brand-ink decoration-[1.5px] underline-offset-4">{label}</span>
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

/** A small white tile holding one product photo, used in the hero and the range panels. */
function PhotoTile({ product, className }: { product: StoreProduct; className?: string }) {
  return (
    <Link href={`/shop/${encodeURIComponent(product.code)}`} aria-label={product.name} className={cn("block aspect-square overflow-hidden rounded-2xl bg-white p-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/30", className)}>
      {product.image_url && (
        <span className="relative block size-full">
          <Photo src={product.image_url} alt="" sizes="(min-width: 768px) 17vw, 33vw" className="object-cover transition duration-500 hover:scale-[1.04]" />
        </span>
      )}
    </Link>
  );
}

const tileLabel = "text-[11px] font-extrabold tracking-[0.14em] uppercase";
const priceTile = "flex h-full flex-col p-5 ring-[1.5px] ring-brand-ink transition-transform group-hover:-translate-y-0.5 md:p-6";

export function HomeLanding({ products, categories, sales, home, collection, delivery, name }: {
  products: StoreProduct[];
  categories: StoreCategory[];
  /** The sales running now, soonest to end first. */
  sales: StoreSale[];
  /** What the home page shows and in what order, set in the dashboard under Online Store, Theme. */
  home: HomeConfig;
  collection: { slug: string; title: string; products: StoreProduct[] } | null;
  /** The delivery charge and the order value that makes it free, when the store has set them. */
  delivery: DeliveryTerms | null;
  /** The store's name, which leads the two range titles: "Zaroori Care", "Zaroori Home". */
  name: string;
}) {
  const featured = products[0];
  const promos = products.slice(1, 3);
  const onSale = products.filter((product) => product.compare_at != null).slice(0, 10);
  const endsOn = (sale: StoreSale) => new Date(sale.ends_at).toLocaleDateString("en-PK", { day: "numeric", month: "long", timeZone: "Asia/Karachi" });
  const photoFor = (category: StoreCategory) => CATEGORY_PHOTO[category.name] ?? products.find((product) => product.category === category.name)?.image_url;

  // Sets are sold from their own shelf, so the price steps, the ranges and the top ten leave them out.
  const setCategory = categories.find((category) => isSetCategory(category.name) && category.count > 0) ?? null;
  const sets = setCategory ? products.filter((product) => product.category === setCategory.name) : [];
  const plain = products.filter((product) => !isSetCategory(product.category));
  const withPhoto = plain.filter((product) => product.image_url);
  const steps = priceSteps(plain.map((product) => product.sell_price));
  const ranked = plain.filter((product) => product.rank != null).sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  const fresh = plain.filter((product) => product.is_new);
  // The best sellers when enough has sold to rank them, otherwise what is new, otherwise the start of the shelf.
  const lead = ranked.length > 0 ? { title: `Top ${ranked.length} right now`, items: ranked } : fresh.length >= 5 ? { title: "New on the shelf", items: fresh.slice(0, 10) } : { title: "On the shelf", items: plain.slice(0, 10) };
  const dearest = products.reduce((max, product) => Math.max(max, product.sell_price), 0);
  const eyebrow = home.eyebrow || (dearest > 0 ? `Nothing over ${rupees(dearest)}` : "");
  const stepNames = steps.map((step) => rupees(step.price));
  const fixedPrices = new Set(plain.map((product) => product.sell_price)).size <= 3 && steps.length > 1;
  const lede = `Small, useful care and home essentials for everyday jobs.${fixedPrices ? ` ${["One price", "Two prices", "Three prices"][steps.length - 1]}: ${stepNames.slice(0, -1).join(", ")} and ${stepNames.at(-1)}.` : ""}`;
  const heroPhotos = [...ranked, ...withPhoto.filter((product) => product.rank == null)].filter((product) => product.image_url).slice(0, 6);
  const ranges = RANGES.map((range) => {
    const items = plain.filter((product) => rangeOf(product.category) === range.key);
    const names = [...new Set(items.map((product) => product.category))].sort(categoryOrder);
    return { ...range, items, names };
  }).filter((range) => range.items.length > 0);
  const needs = categories.filter((category) => category.count > 0).sort((a, b) => Number(isSetCategory(a.name)) - Number(isSetCategory(b.name)) || categoryOrder(a.name, b.name));

  const hero = (
    <section className="bg-brand-yellow">
      <div className={cn("store-wrap grid items-center gap-10 py-10 md:py-14 lg:gap-14", heroPhotos.length >= 3 && "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]")}>
        <div>
          {eyebrow && <p className={tileLabel}>{eyebrow}</p>}
          <h1 className="mt-3 max-w-[14ch] font-serif text-[2.75rem] leading-[0.98] sm:text-6xl lg:text-[4.25rem]">{home.title}</h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed">{lede}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="#top" className={cn(buttonVariants({ size: "lg" }), "font-bold")}>{ranked.length > 0 ? `Shop the Top ${ranked.length}` : "Shop the shelf"}</Link>
            {setCategory ? (
              <Link href={shopHref({ category: setCategory.name })} className={cn(buttonVariants({ variant: "stroke", size: "lg" }))}>See {setCategory.name}</Link>
            ) : (
              <Link href="/shop" className={cn(buttonVariants({ variant: "stroke", size: "lg" }))}>See all {products.length}</Link>
            )}
          </div>
        </div>
        {heroPhotos.length >= 3 && (
          <div className="grid grid-cols-3 gap-3 md:gap-4">
            {heroPhotos.map((product) => <PhotoTile key={product.code} product={product} className="shadow-[0_3px_0_var(--color-brand-ink)]" />)}
          </div>
        )}
      </div>
    </section>
  );

  const services = [
    { icon: Banknote, title: "Cash on delivery", body: "Pay at your door when it arrives." },
    delivery?.freeOver
      ? { icon: Truck, title: `Free delivery from ${rupees(delivery.freeOver)}`, body: `Under that, a flat ${rupees(delivery.fee)}.` }
      : delivery && delivery.fee === 0
        ? { icon: Truck, title: "Free delivery", body: "On every order." }
        : { icon: Truck, title: "Delivered to your door", body: delivery ? `A flat ${rupees(delivery.fee)} an order.` : "The charge shows at checkout, before you order." },
    { icon: RefreshCw, title: "Returns and replacement", body: "Blunt, broken or leaking? Tell us." },
    { icon: Tag, title: dearest > 0 ? `Nothing over ${rupees(dearest)}` : "Plain prices", body: "The price on the card is the price at checkout." },
  ];

  const blocks: Record<HomeSection, ReactNode> = {
    prices: (steps.length > 0 || setCategory) && (
      <section className="store-wrap mt-10 md:mt-12">
        <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.price}>
              <Link href={stepHref(step)} className="group block h-full rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                <Card className={cn(priceTile, index === 1 && "bg-(--color-brand-mist)")}>
                  <span className={tileLabel}>{step.label}</span>
                  <CardTitle className="mt-2 text-[2rem] leading-none md:text-[2.6rem]">{rupees(step.price)}</CardTitle>
                  <CardDescription className="mt-3 inline-flex items-center gap-1 text-[13px]">{step.count} {step.count === 1 ? "item" : "items"} <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" /></CardDescription>
                </Card>
              </Link>
            </li>
          ))}
          {setCategory && (
            <li>
              <Link href={shopHref({ category: setCategory.name })} className="group block h-full rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                <Card className={cn(priceTile, "bg-brand-yellow")}>
                  <span className={tileLabel}>Gift-ready</span>
                  <CardTitle className="mt-2 text-[2rem] leading-none md:text-[2.6rem]">Sets</CardTitle>
                  <CardDescription className="mt-3 inline-flex items-center gap-1 text-[13px] text-brand-ink">{setCategory.count} {setCategory.count === 1 ? "set" : "sets"} <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" /></CardDescription>
                </Card>
              </Link>
            </li>
          )}
        </ul>
      </section>
    ),
    ranges: ranges.length > 0 && (
      <section className={cn("store-wrap mt-8 grid gap-4 md:mt-10", ranges.length > 1 && "lg:grid-cols-2")}>
        {ranges.map((range) => (
          <Card key={range.key} className="rounded-[1.75rem] p-6 ring-0 md:p-7" style={{ background: range.tone }}>
            <h2 data-slot="card-title" className="font-serif text-[1.75rem] leading-tight md:text-[2rem]">{name} {range.title}</h2>
            <div className="mt-2 flex items-start justify-between gap-6">
              <CardDescription className="text-brand-ink/65">
                {range.items.length} {range.items.length === 1 ? "essential" : "essentials"} for {range.names.slice(0, 7).join(", ").toLowerCase()}{range.names.length > 7 ? " and more" : ""}
              </CardDescription>
              <Link href={rangeHref(range.key)} className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-extrabold">
                Shop <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-4 gap-3">
              {range.items.filter((product) => product.image_url).slice(0, 4).map((product) => <PhotoTile key={product.code} product={product} className="rounded-xl p-1.5" />)}
            </div>
          </Card>
        ))}
      </section>
    ),
    top: lead.items.length > 0 && (
      <section id="top" className={cn(SECTION, "scroll-mt-32")}>
        <SectionHead title={lead.title} href="/shop" label={`See all ${products.length}`} />
        <ProductGrid products={lead.items} numbered className="mt-6 md:mt-8" />
      </section>
    ),
    services: (
      <section className="mt-12 mb-0! border-t border-brand-ink/10 md:mt-16">
        <ul className="store-wrap grid grid-cols-1 gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-yellow text-brand-ink"><Icon aria-hidden className="size-[18px]" /></span>
                <span>
                  <span className="block text-sm font-extrabold">{item.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-brand-ink/60">{item.body}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    ),
    sale: (sales.length > 0 || onSale.length > 0) && (
      <section className={SECTION}>
        {sales.length > 0 ? (
          <ul className="grid gap-4">
            {sales.slice(0, 3).map((sale) => (
              <li key={sale.slug}>
                <Card className="flex flex-col gap-6 rounded-[1.75rem] bg-brand-ink p-7 text-white ring-0 md:flex-row md:items-center md:justify-between md:p-10">
                <div>
                  <p className={cn(tileLabel, "text-brand-yellow")}>On now · ends {endsOn(sale)}</p>
                  <p className="mt-3 font-serif text-3xl leading-tight text-balance md:text-[2.75rem]">{sale.title}</p>
                  {sale.blurb && <p className="mt-3 max-w-xl leading-relaxed text-white/70">{sale.blurb}</p>}
                </div>
                <Link href={`/sale/${sale.slug}`} className={cn(buttonVariants({ variant: "brand", size: "lg" }), "w-fit shrink-0 font-bold")}>Shop this sale</Link>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <SectionHead title="On sale" href="/sale" label="All sales" />
        )}
        {onSale.length > 0 && <ProductGrid products={onSale} className="mt-6 md:mt-8" />}
      </section>
    ),
    departments: needs.length > 0 && (
      <section className="mist mt-12 py-12 md:mt-16 md:py-16">
        <div className="store-wrap">
          <SectionHead title="Shop by need" />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:mt-8 lg:grid-cols-6">
            {needs.map((category) => {
              const set = isSetCategory(category.name);
              const photo = products.find((product) => product.category === category.name && product.image_url)?.image_url;
              const range = RANGES.find((item) => item.key === rangeOf(category.name));
              return (
                <Link
                  key={category.name}
                  href={shopHref({ category: category.name })}
                  className="group block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                >
                  <Card className={cn("flex h-full flex-col rounded-2xl p-3.5 ring-0 transition-transform group-hover:-translate-y-0.5", set && "bg-brand-yellow")} style={set ? undefined : { background: toneOf(category.name) }}>
                  <span className="block size-13 overflow-hidden rounded-lg bg-white p-1">
                    {photo && <span className="relative block size-full"><Photo src={photo} alt="" sizes="64px" className="object-cover" /></span>}
                  </span>
                  <span className="mt-3 flex items-start justify-between gap-2">
                    <span className="text-sm leading-snug font-extrabold">{category.name}</span>
                    <span className="pt-0.5 text-xs text-brand-ink/55 tabular-nums">{category.count}</span>
                  </span>
                  <span className="mt-2 pt-1 text-[10px] font-bold tracking-[0.12em] text-brand-ink/55 uppercase">{set ? "Ready-made sets" : `${name} ${range?.title ?? ""}`}</span>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    ),
    sets: setCategory && sets.length > 0 && (
      <section className={SECTION}>
        <SectionHead title={setCategory.name} href={shopHref({ category: setCategory.name })} label="All sets" />
        <ProductGrid products={sets.slice(0, 5)} className="mt-6 md:mt-8" />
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
        <ProductGrid products={collection.products.slice(0, 10)} className="mt-6 md:mt-8" />
      </section>
    ),
    by_department: categories.map((category) => {
      const items = products.filter((product) => product.category === category.name);
      if (items.length === 0) return null;
      const photo = photoFor(category);
      return (
        <section key={category.name} className={SECTION}>
          <SectionHead title={category.name} href={shopHref({ category: category.name })} label="See all" />
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-4 md:mt-8 md:grid-cols-4 lg:grid-cols-5 min-[2200px]:grid-cols-7">
            {/* The department's own tile leads the row, so a department with two products still fills it. */}
            <Link href={shopHref({ category: category.name })} className="group relative isolate col-span-2 flex min-h-36 flex-col justify-end overflow-hidden rounded-[1.25rem] bg-brand-ink p-5 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/30 md:col-span-1 md:min-h-0">
              {photo && <Photo src={photo} alt="" sizes="(min-width: 768px) 25vw, 100vw" className="-z-10 object-cover transition duration-700 ease-out group-hover:scale-105" />}
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-ink/85 via-brand-ink/25 to-brand-ink/5" />
              <span className="text-[11px] font-medium tracking-[0.16em] text-white/70 uppercase">{category.count} products</span>
              <span className="mt-1 font-serif text-2xl leading-tight tracking-tight">{category.name}</span>
              <span className="mt-4 inline-flex h-9 w-fit items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-medium text-brand-ink transition-colors group-hover:bg-brand-yellow">
                Shop {category.name}
                <ArrowRight aria-hidden className="size-3.5 rtl:rotate-180" />
              </span>
            </Link>
            {items.slice(0, 9).map((product) => (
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
          <p className="mt-4 text-sm text-brand-ink/60">New pieces are on the way.</p>
        ) : (
          <ProductGrid products={products.slice(0, 20)} className="mt-6 md:mt-8" />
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
    // The last section keeps clear of the footer, except the strip of promises, which sits right on it.
    <div className="[&>section:last-child]:mb-14">
      {hero}
      {home.sections.filter((section) => section.on).map((section) => {
        const own = home.blocks.find((block) => blockKey(block.id) === section.key);
        return <Fragment key={section.key}>{own ? <OwnBlock block={own} /> : blocks[section.key as HomeSection]}</Fragment>;
      })}
    </div>
  );
}
