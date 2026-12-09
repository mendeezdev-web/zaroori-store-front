import Link from "next/link";

import { listStoreCollections } from "@/lib/server/store-content";

export const metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const collections = await listStoreCollections();

  return (
    <div className="store-wrap py-10 md:py-14">
      <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Shop</p>
      <h1 className="mt-2 font-serif text-5xl tracking-tight md:text-6xl">Collections</h1>
      {collections.length === 0 ? (
        <p className="mt-8 text-sm text-brand-ink/60">
          No collections yet. <Link href="/shop" className="underline">Open the shop</Link>.
        </p>
      ) : (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <li key={collection.slug}>
              <Link href={`/collections/${collection.slug}`} className="block h-full rounded-[1.25rem] bg-white p-6 transition-shadow hover:shadow-md">
                <h2 className="font-serif text-2xl tracking-tight">{collection.title}</h2>
                {collection.description && <p className="mt-2 text-sm leading-relaxed text-brand-ink/60">{collection.description}</p>}
                <p className="mt-4 text-[11px] font-medium tracking-[0.16em] text-brand-ink/40 uppercase">
                  {collection.count} {collection.count === 1 ? "product" : "products"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
