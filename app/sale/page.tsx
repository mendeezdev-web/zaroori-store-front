import { ArrowRight, Tag } from "lucide-react";
import Link from "next/link";

import { EmptyState, PageIntro } from "@/components/store/page-intro";
import { ProductGrid } from "@/components/store/product-card";
import { listLiveSales, listStoreProducts } from "@/lib/server/store-catalog";

export const metadata = { title: "Sale · Zaroori" };

export default async function SaleIndexPage() {
  let sales: Awaited<ReturnType<typeof listLiveSales>> = [];
  let products: Awaited<ReturnType<typeof listStoreProducts>> = [];
  try {
    [sales, products] = await Promise.all([listLiveSales(), listStoreProducts()]);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not load sales";
    return <p className="store-wrap py-20 text-sm">{message}</p>;
  }

  const discounted = products.filter((product) => product.compare_at != null);

  return (
    <div className="store-wrap py-10 md:py-16">
      <PageIntro
        eyebrow="Sale"
        title="On sale now"
        lede="The crossed-out price is the usual shelf price. Checkout charges the lower one until the sale ends."
      />

      {sales.length > 0 && (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 md:mt-12 min-[1600px]:grid-cols-3">
          {sales.map((sale) => (
            <li key={sale.slug}>
              <Link
                href={`/sale/${sale.slug}`}
                className="group relative flex h-full min-h-44 flex-col overflow-hidden rounded-3xl bg-brand-ink p-6 text-white outline-none transition-shadow duration-300 hover:shadow-xl hover:shadow-brand-ink/15 focus-visible:ring-3 focus-visible:ring-ring/25 md:p-8"
              >
                <span aria-hidden className="absolute -end-10 -top-10 size-40 rounded-full bg-brand-yellow/90 transition-transform duration-700 ease-out group-hover:scale-110" />
                <p className="relative max-w-[80%] font-serif text-3xl leading-tight tracking-tight text-balance md:text-4xl">{sale.title}</p>
                {sale.blurb && <p className="relative mt-2 max-w-md text-sm leading-relaxed text-white/70">{sale.blurb}</p>}
                <p className="relative mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-medium">
                  <span className="underline decoration-brand-yellow decoration-2 underline-offset-4">Open this sale</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {discounted.length === 0 ? (
        <EmptyState icon={<Tag />} action="Shop the range" className="mt-10 md:mt-14">
          Nothing is on sale right now.
        </EmptyState>
      ) : (
        <ProductGrid products={discounted} className="mt-12 md:mt-16" />
      )}
    </div>
  );
}
