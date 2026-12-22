import Link from "next/link";
import { Eye } from "lucide-react";

import { ProductArt, DeptGlyph } from "@/components/blush/art";
import { BlushAdd } from "@/components/blush/add-button";
import { Reveal } from "@/components/blush/reveal";
import { Price } from "@/components/store/price";
import { ProductGrid, percentOff } from "@/components/store/product-card";
import type { StoreProduct } from "@/lib/server/store-catalog";
import { storeStyle } from "@/lib/server/store-extras";
import { deptOf } from "@/lib/store/blush";
import { cn } from "@/lib/utils";

const LOW_STOCK = 5;
const pill = "whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] leading-none font-extrabold shadow-sm";

/** A product as the blush shop lists it: a tall photo with its badges, the name, the price and an Add to bag pill. */
export function BlushCard({ product, className }: { product: StoreProduct; className?: string }) {
  const soon = product.stock_qty < 1;
  const low = !soon && product.stock_qty <= LOW_STOCK;
  const off = percentOff(product);
  const dept = deptOf(product.category);
  return (
    <article className={cn("bl-card group", className)}>
      <Link href={`/shop/${encodeURIComponent(product.code)}`} className="block rounded-[1.5rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
        <div className="bl-media relative aspect-[4/5]" style={{ background: dept.tone }}>
          {product.image_url ? (
            // Signed store photo. next/image would need a remote pattern for every Supabase host.
            <img src={product.image_url} alt={product.name} loading="lazy" className={cn("absolute inset-0 size-full object-cover", soon && "opacity-70 saturate-[0.7]")} />
          ) : (
            <ProductArt code={product.code} category={product.category} />
          )}
          <span className="absolute top-2.5 left-2.5 z-10 flex flex-col items-start gap-1.5">
            {soon && <span className={cn(pill, "bg-white/95 text-bl-berry")}>Coming soon</span>}
            {!soon && product.rank != null && <span className={cn(pill, "bg-brand-ink text-white")}>#{product.rank} seller</span>}
            {off != null && !soon && <span className={cn(pill, "bg-brand-yellow text-white")}>−{off}%</span>}
          </span>
          {!soon && product.is_new && product.rank == null && <span className={cn(pill, "absolute top-2.5 right-2.5 z-10 bg-bl-butter text-brand-ink")}>New</span>}
          {low && <span className={cn(pill, "absolute bottom-2.5 left-2.5 z-10 bg-white/95 text-[#a1560b]")}>Only {product.stock_qty} left</span>}
          <span className="bl-quick bl-glass absolute right-2.5 bottom-2.5 z-10 hidden items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-extrabold text-brand-ink md:inline-flex">
            <Eye aria-hidden className="size-3.5" /> Quick look
          </span>
        </div>
        <div className="px-3.5 pt-3">
          <p className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: dept.deep }}>
            <DeptGlyph category={product.category} className="size-3.5" />
            {product.category}
          </p>
          <h3 className="mt-1 line-clamp-2 min-h-[2.5em] text-[0.9rem] leading-snug font-bold text-brand-ink">{product.name}</h3>
        </div>
      </Link>
      <div className="mt-auto grid gap-2.5 px-3.5 pt-2 pb-3.5">
        <Price amount={product.sell_price} compare={product.compare_at} className="font-serif text-[1.1rem] tabular-nums" />
        {soon ? (
          <span className="inline-flex h-10 w-full items-center justify-center rounded-full bg-brand-ink/5 text-[13px] font-extrabold text-brand-ink/55">Coming soon</span>
        ) : (
          <BlushAdd code={product.code} name={product.name} price={product.sell_price} />
        )}
      </div>
    </article>
  );
}

/** Cards in a grid that fade up one after the other as the page scrolls. `wide` leaves room for a sidebar. */
export function BlushGrid({ products, className, wide = false }: { products: StoreProduct[]; className?: string; wide?: boolean }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5", wide ? "xl:grid-cols-4" : "lg:grid-cols-4 xl:grid-cols-5", className)}>
      {products.map((product, index) => (
        <Reveal key={product.code} delay={(index % 4) * 70} className="flex min-w-0">
          <BlushCard product={product} className="w-full" />
        </Reveal>
      ))}
    </div>
  );
}

/** The right grid for the store: blush cards in a blush shop, the usual cards everywhere else. */
export async function StyledGrid({ products, className, numbered = false }: { products: StoreProduct[]; className?: string; numbered?: boolean }) {
  return (await storeStyle()) === "blush" ? <BlushGrid products={products} className={className} /> : <ProductGrid products={products} className={className} numbered={numbered} />;
}
