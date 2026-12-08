import Link from "next/link";

import { ProductCard } from "@/components/store/product-card";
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
    <div className="store-wrap py-10 md:py-14">
      <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Sale</p>
      <h1 className="mt-2 font-serif text-5xl tracking-tight md:text-6xl">On sale now</h1>
      <p className="mt-3 max-w-lg text-sm text-brand-ink/55">The crossed-out price is the usual shelf price. Checkout charges the lower one until the sale ends.</p>

      {sales.length > 0 && (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {sales.map((sale) => (
            <li key={sale.slug}>
              <Link href={`/sale/${sale.slug}`} className="block rounded-[1.25rem] bg-white p-5 ring-1 ring-brand-ink/10 hover:ring-brand-ink/30">
                <p className="font-serif text-3xl tracking-tight">{sale.title}</p>
                {sale.blurb && <p className="mt-2 text-sm text-brand-ink/60">{sale.blurb}</p>}
                <p className="mt-3 text-sm underline decoration-brand-yellow decoration-2 underline-offset-4">Open this sale</p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {discounted.length === 0 ? (
        <p className="mt-10 text-sm text-brand-ink/60">Nothing is on sale right now. <Link href="/shop" className="underline">Shop the range</Link>.</p>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 min-[1600px]:grid-cols-4">
          {discounted.map((product) => (
            <ProductCard key={product.code} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
