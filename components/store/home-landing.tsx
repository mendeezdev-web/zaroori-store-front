import { Fragment, type ReactNode } from "react";

/** A block the owner added in the dashboard: a picture banner, a piece of text or a video. Draws nothing until it is filled in. */
function OwnBlock({ block }: { block: HomeBlock }) {
  if (block.kind === "image") {
    if (!block.image) return null;
    const src = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/sku-photos/${block.image}`;
    const picture = (
      <span className="relative block overflow-hidden rounded-[1.4rem] bg-brand-ink/5">
        <img src={src} alt={block.title || ""} loading="lazy" className="aspect-[5/2] w-full object-cover" />
        {block.title && (
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-6 pt-16 pb-6 font-serif text-2xl tracking-tight text-white md:text-4xl">{block.title}</span>
        )}
      </span>
    );
    return <section className="store-wrap mt-14">{block.href ? <Link href={block.href} className="block">{picture}</Link> : picture}</section>;
  }
  if (block.kind === "video") {
    if (!block.video) return null;
    return (
      <section className="store-wrap mt-14">
        {block.title && <h2 className="mb-4 font-serif text-3xl tracking-tight md:text-4xl">{block.title}</h2>}
        <div className="overflow-hidden rounded-[1.4rem] bg-brand-ink">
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
  return (
    <section className="store-wrap mt-14">
      <div className="rounded-[1.4rem] bg-white p-6 ring-1 ring-brand-ink/10 md:p-10">
        {block.title && <h2 className="font-serif text-3xl tracking-tight md:text-4xl">{block.title}</h2>}
        <div className="mt-4 max-w-2xl"><PlainText body={block.body} /></div>
      </div>
    </section>
  );
}
import Link from "next/link";
import { Truck, Wallet, Warehouse } from "lucide-react";

import { Price } from "@/components/store/price";
import { ProductCard, ProductMedia } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { StoreCategory, StoreProduct } from "@/lib/server/store-catalog";
import { PlainText } from "@/components/store/plain-text";
import { CATEGORY_PHOTO } from "@/lib/store/category-photos";
import { blockKey, type HomeBlock, type HomeConfig, type HomeSection } from "@/lib/store/extras";
import { shopHref } from "@/lib/store/nav";

const SERVICES = [
  { title: "Plain prices", body: "What you see is the rupee price." },
  { title: "Live stock", body: "The card says when a piece is gone." },
  { title: "Wallet or card", body: "JazzCash, EasyPaisa, or card." },
  { title: "Packed to your door", body: "Name, phone, and an address." },
];

const STEPS = [
  { n: "01", title: "Pick a piece", body: "Search, or open a department. The price on the card is the price at checkout." },
  { n: "02", title: "Leave a number", body: "Name, phone, and address. JazzCash, EasyPaisa, or card is recorded with the order." },
  { n: "03", title: "We pack it", body: "Stock comes off the shelf when the order is placed. We use your phone if we need you." },
];

const NOTES = [
  { icon: Wallet, title: "Rupee prices", body: "The price on the card is the price you pay. No hidden fee on the product." },
  { icon: Warehouse, title: "What is on the shelf", body: "Stock comes off when an order is placed, and the card says when it is gone." },
  { icon: Truck, title: "Order by phone", body: "Leave a number at checkout. JazzCash, EasyPaisa, or card is recorded with the order." },
];

export function HomeLanding({ products, categories, home, collection }: {
  products: StoreProduct[];
  categories: StoreCategory[];
  /** What the home page shows and in what order, set in the dashboard under Online Store, Theme. */
  home: HomeConfig;
  collection: { slug: string; title: string; products: StoreProduct[] } | null;
}) {
  const featured = products[0];
  const promos = products.slice(1, 3);
  const onSale = products.filter((product) => product.compare_at != null).slice(0, 4);

  const hero = (
      <section className="store-wrap pt-4 md:pt-6">
        <div className="relative isolate min-h-[32rem] overflow-hidden rounded-[1.6rem] md:min-h-[38rem] min-[2200px]:min-h-[44rem]">
          <img src="/landing/hero-home.jpg" alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-ink/80 via-brand-ink/25 to-brand-ink/10" />
          <div className="relative flex min-h-[32rem] flex-col justify-end p-5 sm:p-8 md:min-h-[38rem] md:p-12 min-[2200px]:min-h-[44rem]">
            <p className="text-[11px] font-medium tracking-[0.18em] text-white/70 uppercase">{home.eyebrow}</p>
            <h1 className="mt-3 max-w-[12ch] font-serif text-5xl leading-[0.95] tracking-tight text-white sm:text-6xl md:text-7xl">{home.title}</h1>
            <form action="/shop" className="mt-6 flex max-w-xl items-center rounded-full bg-white p-1 shadow-lift">
              <input name="q" placeholder="Search the market" aria-label="Search products" className="h-12 min-w-0 flex-1 bg-transparent px-4 text-base outline-none" />
              <Button type="submit" size="lg">Search</Button>
            </form>
          </div>
        </div>
      </section>
  );

  const blocks: Record<HomeSection, ReactNode> = {
    services: (
      <section className="store-wrap mt-4">
        <ul className="grid grid-cols-2 gap-2 rounded-[1.4rem] bg-white p-3 ring-1 ring-brand-ink/10 sm:grid-cols-4">
          {SERVICES.map((item) => (
            <li key={item.title} className="rounded-2xl bg-brand-paper px-4 py-3">
              <p className="text-sm font-medium">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-brand-ink/55">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>
    ),
    sale: onSale.length > 0 && (
        <section className="store-wrap mt-10 md:mt-14">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-3xl tracking-tight md:text-4xl">On sale</h2>
            <Link href="/sale" className="text-sm underline decoration-brand-yellow decoration-2 underline-offset-4">All sales</Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {onSale.map((product) => (
              <ProductCard key={product.code} product={product} />
            ))}
          </div>
        </section>
      ),
    departments: categories.length > 0 && (
        <section className="store-wrap mt-10 md:mt-14">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-3xl tracking-tight md:text-4xl">Departments</h2>
            <Link href="/categories" className="text-sm underline decoration-brand-yellow decoration-2 underline-offset-4">All departments</Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {categories.map((category) => {
              const photo = CATEGORY_PHOTO[category.name] ?? products.find((product) => product.category === category.name)?.image_url;
              return (
                <Link key={category.name} href={shopHref({ category: category.name })} className="group relative min-h-52 overflow-hidden rounded-[1.4rem] sm:min-h-64">
                  {photo ? (
                    <img src={photo} alt="" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105" />
                  ) : (
                    <span className="absolute inset-0 bg-brand-paper" />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-brand-ink/75 via-brand-ink/10 to-transparent" />
                  <span className="relative flex min-h-52 flex-col justify-end p-4 text-white sm:min-h-64 sm:p-5">
                    <span className="font-serif text-3xl tracking-tight">{category.name}</span>
                    <span className="mt-1 text-sm text-white/75">{category.count} products</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ),
    window: featured && (
        <section className="store-wrap mt-14">
          <h2 className="font-serif text-3xl tracking-tight md:text-4xl">In the window</h2>
          <div className="mt-5 grid overflow-hidden rounded-[1.6rem] bg-white ring-1 ring-brand-ink/10 md:grid-cols-2">
            <ProductMedia product={featured} className="min-h-72 md:min-h-[28rem]" />
            <div className="flex flex-col justify-center px-5 py-8 md:px-12">
              <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">{featured.category}</p>
              <h3 className="mt-3 font-serif text-4xl tracking-tight md:text-5xl">{featured.name}</h3>
              <Price amount={featured.sell_price} compare={featured.compare_at} className="mt-4 block font-serif text-3xl" />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-ink/60">
                {featured.stock_qty > 0 ? `${featured.stock_qty} on the shelf.` : "Out of stock for now."} Ships after the order is placed.
              </p>
              <Link href={`/shop/${encodeURIComponent(featured.code)}`} className="mt-6 inline-flex h-12 w-fit items-center rounded-full bg-brand-ink px-6 text-sm font-medium text-white">
                View this piece
              </Link>
            </div>
          </div>
        </section>
      ),
    promos: promos.length > 0 && (
        <section className="store-wrap mt-6 grid gap-3 sm:grid-cols-2">
          {promos.map((product) => (
            <Link key={product.code} href={`/shop/${encodeURIComponent(product.code)}`} className="group relative block min-h-64 overflow-hidden rounded-[1.6rem] md:min-h-80">
              <ProductMedia product={product} className="absolute inset-0 transition duration-500 group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-ink/80 to-transparent p-5 text-white">
                <span className="text-[11px] font-medium tracking-[0.16em] uppercase">{product.category}</span>
                <span className="mt-1 block font-serif text-3xl tracking-tight">{product.name}</span>
                <Price amount={product.sell_price} compare={product.compare_at} tone="paper" className="mt-1 block text-sm" />
              </span>
            </Link>
          ))}
        </section>
      ),
    collection: collection && collection.products.length > 0 && (
      <section className="store-wrap mt-14">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-3xl tracking-tight md:text-4xl">{collection.title}</h2>
          <Link href={`/collections/${collection.slug}`} className="text-sm underline decoration-brand-yellow decoration-2 underline-offset-4">See all</Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 min-[2200px]:grid-cols-6">
          {collection.products.slice(0, 8).map((product) => (
            <ProductCard key={product.code} product={product} />
          ))}
        </div>
      </section>
    ),
    by_department: categories.map((category) => {
        const items = products.filter((product) => product.category === category.name);
        if (items.length === 0) return null;
        return (
          <section key={category.name} className="store-wrap mt-14">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-serif text-3xl tracking-tight md:text-4xl">{category.name}</h2>
              <Link href={shopHref({ category: category.name })} className="text-sm underline decoration-brand-yellow decoration-2 underline-offset-4">See all</Link>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 min-[2200px]:grid-cols-6">
              {items.map((product) => (
                <ProductCard key={product.code} product={product} />
              ))}
            </div>
          </section>
        );
      }),
    all_products: (
      <section className="store-wrap mt-14">
        <h2 className="font-serif text-3xl tracking-tight md:text-4xl">On the floor</h2>
        {products.length === 0 ? (
          <p className="mt-4 text-sm text-brand-ink/60">No products in the catalog yet. Add a SKU in the dashboard and it shows here.</p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 min-[2200px]:grid-cols-6">
            {products.map((product) => (
              <ProductCard key={product.code} product={product} />
            ))}
          </div>
        )}
      </section>
    ),
    text: home.textBody.trim() !== "" && (
      <section className="store-wrap mt-14">
        <div className="rounded-[1.4rem] bg-white p-6 ring-1 ring-brand-ink/10 md:p-10">
          {home.textTitle && <h2 className="font-serif text-3xl tracking-tight md:text-4xl">{home.textTitle}</h2>}
          <div className="mt-4 max-w-2xl"><PlainText body={home.textBody} /></div>
        </div>
      </section>
    ),
    steps: (
      <section className="store-wrap mt-14">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-3xl tracking-tight md:text-4xl">How an order starts</h2>
          <Link href="/delivery" className="text-sm underline decoration-brand-yellow decoration-2 underline-offset-4">Delivery</Link>
        </div>
        <ol className="mt-5 grid gap-3 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.n} className="rounded-[1.4rem] bg-white p-5 ring-1 ring-brand-ink/10">
              <p className="text-[11px] font-medium tracking-[0.16em] text-brand-ink/40">{step.n}</p>
              <h3 className="mt-2 font-serif text-2xl tracking-tight">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-brand-ink/65">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    ),
    cta: (
      <section className="store-wrap mt-14">
        <div className="relative isolate min-h-64 overflow-hidden rounded-[1.6rem] md:min-h-80">
          <img src="/landing/hero-home.jpg" alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-brand-ink/55" />
          <div className="relative flex min-h-64 flex-col items-start justify-end p-6 text-white md:min-h-80 md:p-12">
            <h2 className="max-w-[16ch] font-serif text-4xl tracking-tight md:text-5xl">{home.ctaTitle}</h2>
            <Link href={home.ctaHref} className="mt-6 inline-flex h-12 items-center rounded-full bg-brand-yellow px-6 text-sm font-semibold text-brand-ink">
              {home.ctaLabel}
            </Link>
          </div>
        </div>
      </section>
    ),
    notes: (
      <section className="store-wrap mt-14 grid gap-3 md:grid-cols-3">
        {NOTES.map((note) => {
          const Icon = note.icon;
          return (
            <Card key={note.title}>
              <CardHeader>
                <Icon className="size-5" aria-hidden />
                <CardTitle>{note.title}</CardTitle>
                <CardDescription>{note.body}</CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </section>
    ),
  };

  return (
    <div className="pb-16">
      {hero}
      {home.sections.filter((section) => section.on).map((section) => {
        const own = home.blocks.find((block) => blockKey(block.id) === section.key);
        return <Fragment key={section.key}>{own ? <OwnBlock block={own} /> : blocks[section.key as HomeSection]}</Fragment>;
      })}
    </div>
  );
}
