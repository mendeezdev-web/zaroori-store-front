import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, RotateCcw, Truck, Wallet } from "lucide-react";

import { AddToCart } from "@/components/store/add-to-cart";
import { percentOff, ProductGrid, ProductMedia } from "@/components/store/product-card";
import { getStoreProduct, listStoreProducts } from "@/lib/server/store-catalog";
import { Price } from "@/components/store/price";
import { PlainText } from "@/components/store/plain-text";
import { ProductGallery } from "@/components/store/product-gallery";
import { ProductReviews } from "@/components/store/product-reviews";
import { WishlistButton } from "@/components/store/wishlist-button";
import { productOptions } from "@/lib/server/store-content";
import { productExtras, productReviews, storeExtras } from "@/lib/server/store-extras";
import { storefront } from "@/lib/server/store-catalog";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const product = await getStoreProduct(decodeURIComponent(code)).catch(() => null);
  if (!product) return {};
  const [extras, shop] = await Promise.all([productExtras(product.code), storefront()]);
  const description = extras.seoDescription ?? (extras.description ? extras.description.replace(/\s+/g, " ").slice(0, 160) : undefined);
  return {
    title: extras.seoTitle ?? `${product.name} · ${shop.name}`,
    description,
    openGraph: { title: extras.seoTitle ?? product.name, description, images: product.image_url?.startsWith("/") ? [product.image_url] : undefined },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const product = await getStoreProduct(decodeURIComponent(code));
  if (!product) notFound();

  const [sameCategory, options, extras, reviews] = await Promise.all([
    listStoreProducts({ category: product.category }),
    productOptions(product.code),
    productExtras(product.code),
    productReviews(product.code),
  ]);
  const layout = (await storeExtras()).theme.product;
  const shows = (part: (typeof layout.hide)[number]) => !layout.hide.includes(part);
  const reviewsPart = shows("reviews") && <ProductReviews code={product.code} average={reviews.average} count={reviews.count} reviews={reviews.reviews} />;
  const photos = [product.image_url, ...extras.photos].filter((photo): photo is string => !!photo);
  const optionCodes = new Set(options.map((option) => option.code));
  const related = sameCategory.filter((p) => p.code !== product.code && !optionCodes.has(p.code)).slice(0, 4);

  const off = percentOff(product);
  const soldOut = product.stock_qty < 1;
  const low = !soldOut && product.stock_qty <= 5;

  return (
    <div className="store-wrap py-6 md:py-10">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-brand-ink/55">
        <Link href="/shop" className="transition-colors hover:text-brand-ink">Shop</Link>
        <ChevronRight aria-hidden className="size-3.5 text-brand-ink/30 rtl:rotate-180" />
        <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="transition-colors hover:text-brand-ink">{product.category}</Link>
        <ChevronRight aria-hidden className="size-3.5 text-brand-ink/30 rtl:rotate-180" />
        <span className="max-w-[16rem] truncate text-brand-ink" aria-current="page">{product.name}</span>
      </nav>
      <div className="mt-5 grid items-start gap-8 md:mt-8 md:grid-cols-2 md:gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
        {photos.length > 1 ? (
          <ProductGallery name={product.name} photos={photos} sale={product.compare_at != null} badge={off ? `−${off}%` : undefined} />
        ) : (
          <ProductMedia product={product} className="aspect-[4/5] rounded-[1.75rem] ring-1 ring-brand-ink/5" />
        )}
        <div className="md:sticky md:top-28">
          <p className="eyebrow">{product.code}</p>
          <h1 className="mt-3 font-serif text-[2rem] leading-[1.05] tracking-tight md:text-[2.75rem]">{product.name}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <Price amount={product.sell_price} compare={product.compare_at} className="font-serif text-3xl tracking-tight md:text-4xl" />
            {product.sale_slug && (
              <Link href={`/sale/${product.sale_slug}`} className="inline-flex h-7 items-center rounded-full bg-brand-yellow px-3 text-xs font-semibold text-brand-ink transition hover:brightness-95">
                On sale
              </Link>
            )}
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm font-medium">
            <span aria-hidden className={`size-2 rounded-full ${soldOut ? "bg-brand-ink/30" : low ? "bg-[#d97706]" : "bg-success"}`} />
            <span className={soldOut ? "text-brand-ink/55" : undefined}>{soldOut ? "Out of stock" : low ? `Only ${product.stock_qty} left` : "In stock"}</span>
          </p>
          {options.length > 1 && (
            <nav aria-label="Options" className="mt-7">
              <p className="eyebrow">Options</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {options.map((option) => (
                  <li key={option.code}>
                    <Link
                      href={`/shop/${encodeURIComponent(option.code)}`}
                      aria-current={option.current ? "page" : undefined}
                      className={`inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors ${option.current ? "border-brand-ink bg-brand-ink text-white" : "border-brand-ink/15 bg-white hover:border-brand-ink"} ${option.inStock ? "" : "line-through opacity-50"}`}
                    >
                      {option.label}
                      {!option.inStock && <span className="sr-only"> (out of stock)</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <AddToCart code={product.code} stock={product.stock_qty} price={product.sell_price} />
          <WishlistButton code={product.code} />
          {shows("note") && (
            <div className="mt-6 flex gap-3 rounded-2xl bg-brand-ink/4 p-4">
              <Wallet aria-hidden className="mt-0.5 size-[18px] shrink-0 text-brand-ink/55" />
              <p className="text-sm leading-relaxed text-brand-ink/65">Priced in rupees. Pay by JazzCash, EasyPaisa, card, or cash on delivery. The phone you leave at checkout is how we reach you.</p>
            </div>
          )}
          <ul className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <li>
              <Link href="/delivery" className="flex h-full items-center gap-2.5 rounded-2xl bg-white p-3.5 ring-1 ring-brand-ink/8 transition hover:ring-brand-ink/25">
                <Truck aria-hidden className="size-[18px] shrink-0 text-brand-ink/55" />
                <span className="font-medium">Delivery</span>
              </Link>
            </li>
            <li>
              <Link href="/returns" className="flex h-full items-center gap-2.5 rounded-2xl bg-white p-3.5 ring-1 ring-brand-ink/8 transition hover:ring-brand-ink/25">
                <RotateCcw aria-hidden className="size-[18px] shrink-0 text-brand-ink/55" />
                <span className="font-medium">Returns</span>
              </Link>
            </li>
          </ul>
          {extras.description && (
            <div className="mt-8 border-t border-brand-ink/10 pt-6">
              <PlainText body={extras.description} />
            </div>
          )}
          {shows("details") && <dl className="mt-8 divide-y divide-brand-ink/8 border-y border-brand-ink/10 text-sm">
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-brand-ink/55">Category</dt>
              <dd className="text-end font-medium">{product.category}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-brand-ink/55">Code</dt>
              <dd className="text-end font-medium">{product.code}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-brand-ink/55">Price</dt>
              <dd className="text-end font-medium tabular-nums"><Price amount={product.sell_price} compare={product.compare_at} /></dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-brand-ink/55">In stock</dt>
              <dd className="text-end font-medium tabular-nums">{product.stock_qty}</dd>
            </div>
          </dl>}
        </div>
      </div>
      {!layout.relatedFirst && reviewsPart}
      {shows("related") && related.length > 0 && (
        <section className="mt-16 md:mt-24">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-[1.7rem] leading-tight tracking-tight md:text-4xl">Also in {product.category}</h2>
            <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="text-link shrink-0 pb-1 text-sm font-medium">See all</Link>
          </div>
          <ProductGrid products={related} className="mt-6 md:mt-8" />
        </section>
      )}
      {layout.relatedFirst && reviewsPart}
    </div>
  );
}
