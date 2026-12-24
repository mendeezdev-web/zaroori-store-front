import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";


import { AddToCart } from "@/components/store/add-to-cart";
import { ProductArt } from "@/components/blush/art";
import { StyledGrid } from "@/components/blush/card";
import { percentOff } from "@/components/store/product-card";
import { deliveryTerms, getStoreProduct, listStoreProducts } from "@/lib/server/store-catalog";
import { Price } from "@/components/store/price";
import { PlainText } from "@/components/store/plain-text";
import { ProductGallery } from "@/components/store/product-gallery";
import { ProductData, ProductShare } from "@/components/store/product-share";
import { ProductReviews } from "@/components/store/product-reviews";
import { Photo } from "@/components/store/photo";
import { WishlistButton } from "@/components/store/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { productOptions } from "@/lib/server/store-content";
import { productExtras, productReviews, storeExtras, storeStyle } from "@/lib/server/store-extras";
import { storefront } from "@/lib/server/store-catalog";
import { rupees } from "@/lib/store/money";
import { isSetCategory, rangeHref, rangeOf, RANGES } from "@/lib/store/ranges";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const product = await getStoreProduct(decodeURIComponent(code)).catch(() => null);
  if (!product) return {};
  const [extras, shop] = await Promise.all([productExtras(product.code), storefront()]);
  const description = extras.seoDescription ?? (extras.description ? extras.description.replace(/\s+/g, " ").slice(0, 160) : undefined);
  return {
    title: { absolute: extras.seoTitle ?? `${product.name} · ${shop.name}` },
    description,
    openGraph: { title: extras.seoTitle ?? product.name, description, images: product.image_url ? [product.image_url] : undefined },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const product = await getStoreProduct(decodeURIComponent(code));
  if (!product) notFound();

  const [sameCategory, options, extras, reviews, delivery, shop] = await Promise.all([
    listStoreProducts({ category: product.category }),
    productOptions(product.code),
    productExtras(product.code),
    productReviews(product.code),
    deliveryTerms(),
    storefront(),
  ]);
  const layout = (await storeExtras()).theme.product;
  const blush = (await storeStyle()) === "blush";
  const shows = (part: (typeof layout.hide)[number]) => !layout.hide.includes(part);
  const reviewsPart = shows("reviews") && <ProductReviews code={product.code} average={reviews.average} count={reviews.count} reviews={reviews.reviews} />;
  const photos = [product.image_url, ...extras.photos].filter((photo): photo is string => !!photo);
  const optionCodes = new Set(options.map((option) => option.code));
  const related = sameCategory.filter((p) => p.code !== product.code && !optionCodes.has(p.code)).slice(0, 5);
  const range = blush || isSetCategory(product.category) ? null : RANGES.find((item) => item.key === rangeOf(product.category)) ?? null;
  const rangeName = range ? `${shop.name} ${range.title}` : null;
  const note = product.rank != null ? `#${product.rank} this month` : undefined;

  const off = percentOff(product);
  const soldOut = product.stock_qty < 1;
  const low = !soldOut && product.stock_qty <= 5;

  return (
    <div className="store-wrap py-6 md:py-8">
      <ProductData product={product} photos={photos} description={extras.description} rating={reviews} />
      <Breadcrumb>
        <BreadcrumbList className="text-[13px]">
          <BreadcrumbItem><BreadcrumbLink render={<Link href="/" />} className="underline underline-offset-2">Home</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator>/</BreadcrumbSeparator>
          {range && rangeName && (
            <>
              <BreadcrumbItem><BreadcrumbLink render={<Link href={rangeHref(range.key)} />} className="underline underline-offset-2">{rangeName}</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator>/</BreadcrumbSeparator>
            </>
          )}
          <BreadcrumbItem><BreadcrumbLink render={<Link href={`/shop?category=${encodeURIComponent(product.category)}`} />} className="underline underline-offset-2">{product.category}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator>/</BreadcrumbSeparator>
          <BreadcrumbItem><BreadcrumbPage className="max-w-[16rem] truncate">{product.name}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="mt-5 grid items-start gap-8 md:grid-cols-2 md:gap-10">
        {photos.length > 1 ? (
          <ProductGallery name={product.name} photos={photos} sale={product.compare_at != null} badge={off ? `−${off}%` : undefined} note={note} />
        ) : (
          <Card className="relative aspect-square overflow-hidden p-5 ring-brand-ink/10 md:p-7">
            <span className="absolute top-4 left-4 z-10 flex flex-col items-start gap-1.5">
              {note && <Badge variant="ink" className="h-6 px-2.5">{note}</Badge>}
              {product.compare_at != null && <Badge variant="sale" className="h-6 px-2.5">{off ? `−${off}%` : "Sale"}</Badge>}
            </span>
            {photos[0] ? (
              <span className="relative block size-full">
                <Photo src={photos[0]} alt={product.name} sizes="(min-width: 768px) 50vw, 100vw" eager className="object-contain" />
              </span>
            ) : (
              blush ? (
                <span className="absolute inset-5 overflow-hidden rounded-2xl"><ProductArt code={product.code} category={product.category} /></span>
              ) : (
                <span className="mist grid size-full place-items-center rounded-2xl font-serif text-8xl text-brand-ink/20">{product.name.slice(0, 1)}</span>
              )
            )}
          </Card>
        )}
        <div className="md:sticky md:top-32">
          <p className="text-[11px] font-bold tracking-[0.14em] text-brand-ink/60 uppercase">{[rangeName, product.category].filter(Boolean).join(" · ")}</p>
          <h1 className="mt-3 font-serif text-[2.1rem] leading-[1.05] md:text-[2.75rem]">{product.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <Price amount={product.sell_price} compare={product.compare_at} className="font-serif text-[2rem] md:text-[2.4rem]" />
            {product.sale_slug && (
              <Badge variant="sale" className="h-7 px-3" render={<Link href={`/sale/${product.sale_slug}`} />}>On sale</Badge>
            )}
          </div>
          <p className="mt-3 flex items-center gap-2 text-sm font-bold">
            <span aria-hidden className={`size-2 rounded-full ${soldOut ? "bg-brand-ink/30" : low ? "bg-[#d97706]" : "bg-success"}`} />
            <span className={soldOut ? "text-brand-ink/55" : undefined}>{soldOut ? (blush ? "Coming soon" : "Out of stock") : low ? `Only ${product.stock_qty} left` : "In stock"}</span>
          </p>
          {extras.description && (
            <div className="mt-5">
              <PlainText body={extras.description} />
            </div>
          )}
          {options.length > 1 && (
            <nav aria-label="Options" className="mt-7">
              <p className="eyebrow">Options</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {options.map((option) => (
                  <li key={option.code}>
                    <Link
                      href={`/shop/${encodeURIComponent(option.code)}`}
                      aria-current={option.current ? "page" : undefined}
                      className={cn(buttonVariants({ variant: option.current ? "default" : "chip" }), !option.inStock && "line-through opacity-50")}
                    >
                      {option.label}
                      {!option.inStock && <span className="sr-only"> (out of stock)</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <AddToCart code={product.code} name={product.name} stock={product.stock_qty} price={product.sell_price} soldOutLabel={blush ? "Coming soon" : undefined} />
          <WishlistButton code={product.code} />
          <ProductShare product={product} />
          {shows("note") && (
            <Card className="mt-5 rounded-2xl bg-(--color-brand-mist) p-4 ring-0 md:p-5">
            <ul className="grid gap-2 text-[13px] leading-relaxed">
              <li>
                <Link href="/delivery" className="hover:underline">
                  {delivery?.freeOver ? <><b>Free delivery from {rupees(delivery.freeOver)}.</b> Under that, a flat {rupees(delivery.fee)}.</> : delivery && delivery.fee === 0 ? <b>Free delivery on every order.</b> : <><b>Delivered to your door.</b> {delivery ? `A flat ${rupees(delivery.fee)} an order.` : "The charge shows at checkout, before you order."}</>}
                </Link>
              </li>
              <li><b>Cash on delivery.</b> Pay the rider when it arrives.</li>
              <li><Link href="/returns" className="hover:underline"><b>Returns and replacement</b> if anything arrives damaged.</Link></li>
            </ul>
            </Card>
          )}
          {shows("details") && <dl className="mt-6 divide-y divide-brand-ink/8 border-y border-brand-ink/10 text-sm">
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
              <dd className="text-end font-medium tabular-nums">{soldOut && blush ? "Coming soon" : product.stock_qty}</dd>
            </div>
          </dl>}
        </div>
      </div>
      {!layout.relatedFirst && reviewsPart}
      {shows("related") && related.length > 0 && (
        <section className="mt-14 md:mt-20">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-[1.75rem] leading-tight md:text-[2.25rem]">More in {product.category}</h2>
            <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="shrink-0 pb-1 text-sm font-bold underline decoration-[1.5px] underline-offset-4">See all</Link>
          </div>
          <StyledGrid products={related} className="mt-6 md:mt-8" />
        </section>
      )}
      {layout.relatedFirst && reviewsPart}
    </div>
  );
}
