import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/store/product-card";
import { getStoreCollection } from "@/lib/server/store-content";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const found = await getStoreCollection((await params).slug);
  if (!found) return {};
  return { title: found.collection.title, description: found.collection.description ?? undefined };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const found = await getStoreCollection((await params).slug);
  if (!found) notFound();
  const { collection, products } = found;

  return (
    <div className="store-wrap py-10 md:py-14">
      <p className="text-sm text-brand-ink/50">
        <Link href="/collections" className="hover:underline">Collections</Link>
      </p>
      <h1 className="mt-3 font-serif text-5xl tracking-tight md:text-6xl">{collection.title}</h1>
      {collection.description && <p className="mt-4 max-w-2xl text-base leading-relaxed text-brand-ink/60">{collection.description}</p>}
      {products.length === 0 ? (
        <p className="mt-8 text-sm text-brand-ink/60">Nothing in this collection right now.</p>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.code} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
