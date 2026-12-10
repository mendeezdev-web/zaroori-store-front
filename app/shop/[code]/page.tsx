import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AddToCart } from "@/components/store/add-to-cart";
import { ProductCard, ProductMedia } from "@/components/store/product-card";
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
  const related = sameCategory.filter((p) => p.code !== product.code && !optionCodes.has(p.code)).slice(0, 3);

  return (
    <div className="store-wrap py-8 md:py-12">
      <p className="text-sm text-brand-ink/50">
        <Link href="/shop" className="hover:underline">Shop</Link>
        <span className="px-2">/</span>
        <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:underline">{product.category}</Link>
      </p>
      <div className="mt-6 grid items-start gap-8 md:grid-cols-2 md:gap-14">
        {photos.length > 1 ? (
          <ProductGallery name={product.name} photos={photos} sale={product.compare_at != null} />
        ) : (
          <ProductMedia product={product} className="aspect-[4/5] rounded-[1.6rem]" />
        )}
        <div className="md:pt-6">
          <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">{product.code}</p>
          <h1 className="mt-3 font-serif text-5xl leading-[1.02] tracking-tight">{product.name}</h1>
          {product.sale_slug && (
            <Link href={`/sale/${product.sale_slug}`} className="mt-4 inline-block text-sm underline decoration-brand-yellow decoration-2 underline-offset-4">
              On sale
            </Link>
          )}
          <p className="mt-4">
            <Price amount={product.sell_price} compare={product.compare_at} className="font-serif text-5xl tracking-tight md:text-6xl" />
          </p>
          {shows("note") && <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-ink/60">Priced in rupees. Pay by JazzCash, EasyPaisa, card, or cash on delivery. The phone you leave at checkout is how we reach you.</p>}
          {options.length > 1 && (
            <nav aria-label="Options" className="mt-6">
              <p className="text-[11px] font-medium tracking-[0.16em] text-brand-ink/40 uppercase">Options</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {options.map((option) => (
                  <li key={option.code}>
                    <Link
                      href={`/shop/${encodeURIComponent(option.code)}`}
                      aria-current={option.current ? "page" : undefined}
                      className={`inline-flex h-10 items-center rounded-full border px-4 text-sm ${option.current ? "border-brand-ink bg-brand-ink text-white" : "border-brand-ink/15 bg-white hover:border-brand-ink"} ${option.inStock ? "" : "line-through opacity-60"}`}
                    >
                      {option.label}
                      {!option.inStock && <span className="sr-only"> (out of stock)</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {extras.description && <div className="mt-6"><PlainText body={extras.description} /></div>}
          <AddToCart code={product.code} stock={product.stock_qty} price={product.sell_price} />
          <WishlistButton code={product.code} />
          {shows("details") && <dl className="mt-10 grid grid-cols-2 gap-4 border-t border-brand-ink/10 pt-6 text-sm">
            <div>
              <dt className="text-[11px] font-medium tracking-[0.16em] text-brand-ink/40 uppercase">Category</dt>
              <dd className="mt-1">{product.category}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium tracking-[0.16em] text-brand-ink/40 uppercase">Code</dt>
              <dd className="mt-1">{product.code}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium tracking-[0.16em] text-brand-ink/40 uppercase">Price</dt>
              <dd className="mt-1"><Price amount={product.sell_price} compare={product.compare_at} /></dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium tracking-[0.16em] text-brand-ink/40 uppercase">In stock</dt>
              <dd className="mt-1">{product.stock_qty}</dd>
            </div>
          </dl>}
        </div>
      </div>
      {!layout.relatedFirst && reviewsPart}
      {shows("related") && related.length > 0 && (
        <section className="mt-20">
          <h2 className="font-serif text-3xl tracking-tight">Also in {product.category}</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 min-[2200px]:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.code} product={p} />
            ))}
          </div>
        </section>
      )}
      {layout.relatedFirst && reviewsPart}
    </div>
  );
}
