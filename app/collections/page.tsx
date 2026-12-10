import { ArrowUpRight, Layers } from "lucide-react";
import Link from "next/link";

import { EmptyState, PageIntro } from "@/components/store/page-intro";
import { listStoreCollections } from "@/lib/server/store-content";

export const metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const collections = await listStoreCollections();

  return (
    <div className="store-wrap py-10 md:py-16">
      <PageIntro eyebrow="Shop" title="Collections" />
      {collections.length === 0 ? (
        <EmptyState icon={<Layers />} action="Open the shop" className="mt-10 md:mt-14">
          No collections yet.
        </EmptyState>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 md:mt-12 lg:grid-cols-3 min-[2200px]:grid-cols-4">
          {collections.map((collection) => (
            <li key={collection.slug}>
              <Link
                href={`/collections/${collection.slug}`}
                className="panel group flex h-full min-h-48 flex-col p-6 outline-none transition duration-300 hover:shadow-lg hover:shadow-brand-ink/5 hover:ring-brand-ink/20 focus-visible:ring-3 focus-visible:ring-ring/25 md:p-8"
              >
                <span className="flex items-start justify-between gap-4">
                  <h2 className="font-serif text-2xl leading-tight tracking-tight text-balance md:text-3xl">{collection.title}</h2>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-ink/6 transition-colors group-hover:bg-brand-yellow">
                    <ArrowUpRight className="size-4 rtl:-rotate-90" />
                  </span>
                </span>
                {collection.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-brand-ink/65">{collection.description}</p>}
                <p className="eyebrow mt-auto pt-6">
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
