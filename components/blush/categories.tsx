import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { DeptGlyph } from "@/components/blush/art";
import { Reveal } from "@/components/blush/reveal";
import type { StoreCategory } from "@/lib/server/store-catalog";
import { deptOf, deptOrder } from "@/lib/store/blush";
import { shopHref } from "@/lib/store/nav";

/** The categories page of a blush store: one colourful tile per department. */
export function BlushCategories({ categories, ready }: { categories: StoreCategory[]; ready: Record<string, number> }) {
  const list = categories.filter((item) => item.count > 0).sort((a, b) => deptOrder(a.name, b.name));
  return (
    <div className="store-wrap py-10 md:py-16">
      <header className="max-w-2xl">
        <p className="eyebrow bl-in">Shop</p>
        <h1 className="bl-in mt-2 font-serif text-5xl leading-[1.02] md:text-7xl" style={{ "--d": "80ms" } as React.CSSProperties}>
          Pick a <span className="bl-script text-[1.2em] text-brand-yellow">department</span>
        </h1>
        <p className="bl-in mt-4 text-base text-brand-ink/65 md:text-lg" style={{ "--d": "160ms" } as React.CSSProperties}>{list.length} departments, from skincare tools to hair clips, jewellery and gifts.</p>
      </header>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {list.map((item, index) => {
          const meta = deptOf(item.name);
          const now = ready[item.name] ?? 0;
          return (
            <Reveal key={item.name} delay={(index % 4) * 70} className="flex">
              <Link
                href={shopHref({ category: item.name })}
                className="group/tile relative isolate flex min-h-52 w-full flex-col justify-between overflow-hidden rounded-[2rem] p-5 outline-none transition-all duration-500 hover:-translate-y-2 hover:rotate-[0.6deg] hover:shadow-[0_28px_44px_-22px_rgb(181_21_90/0.55)] focus-visible:ring-3 focus-visible:ring-brand-yellow sm:min-h-64 sm:p-6"
                style={{ background: `linear-gradient(155deg, ${meta.tone}, color-mix(in oklab, ${meta.tone} 65%, ${meta.deep}))` }}
              >
                <span aria-hidden className="bl-blob absolute -right-10 -bottom-12 -z-10 size-40 bg-white/45 transition-transform duration-700 group-hover/tile:scale-125" />
                <span aria-hidden className="bl-sparkle bl-twinkle absolute top-5 right-5 text-xl" style={{ color: meta.deep }} />
                <span className="grid size-14 place-items-center rounded-full bg-white shadow-md transition-transform duration-500 group-hover/tile:rotate-[14deg] group-hover/tile:scale-110 sm:size-16" style={{ color: meta.deep }}>
                  <DeptGlyph category={item.name} className="size-7 sm:size-8" strokeWidth={1.7} />
                </span>
                <span>
                  <span className="block font-serif text-2xl leading-tight break-words sm:text-[1.7rem]">{item.name}</span>
                  <span className="mt-1.5 hidden text-[13px] leading-snug text-brand-ink/65 sm:block">{meta.blurb}</span>
                  <span className="mt-3 flex items-center justify-between text-[12px] font-extrabold" style={{ color: meta.deep }}>
                    <span>{item.count} items{now > 0 ? ` · ${now} ready` : ""}</span>
                    <ArrowUpRight aria-hidden className="size-4.5 transition-transform duration-300 group-hover/tile:translate-x-1 group-hover/tile:-translate-y-1" />
                  </span>
                </span>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
