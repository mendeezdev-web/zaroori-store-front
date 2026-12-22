import Link from "next/link";
import { ArrowRight, Banknote, Gift, Heart, PackageCheck, RefreshCw, Sparkles, Truck } from "lucide-react";

import { DeptGlyph, ProductArt } from "@/components/blush/art";
import { BlushCard, BlushGrid } from "@/components/blush/card";
import { Rail } from "@/components/blush/rail";
import { Reveal } from "@/components/blush/reveal";
import { Price } from "@/components/store/price";
import type { StoreCategory, StoreProduct, StoreSale } from "@/lib/server/store-catalog";
import { bandHref, deptOf, deptOrder, PRICE_BANDS } from "@/lib/store/blush";
import { shopHref } from "@/lib/store/nav";
import { cn } from "@/lib/utils";

const SECTION = "store-wrap mt-16 md:mt-24";

function Head({ eyebrow, title, script, href, label }: { eyebrow?: string; title: string; script?: string; href?: string; label?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="mt-1.5 font-serif text-[1.9rem] leading-[1.05] md:text-[2.6rem]">
          {title}
          {script && <> <span className="bl-script text-[1.25em] text-brand-yellow">{script}</span></>}
        </h2>
      </div>
      {href && label && (
        <Link href={href} className="group/more inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-bl-berry shadow-[inset_0_0_0_1.5px_rgb(255_95_162/0.3)] transition-all hover:-translate-y-0.5 hover:shadow-[inset_0_0_0_1.5px_var(--color-brand-yellow)]">
          {label}
          <ArrowRight aria-hidden className="size-4 transition-transform group-hover/more:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

/** A product photo in a hero shape, or the pastel art when it has none yet. */
function Shot({ product, className, shape }: { product: StoreProduct; className?: string; shape: string }) {
  return (
    <Link href={`/shop/${encodeURIComponent(product.code)}`} aria-label={product.name} className={cn("group/shot relative block overflow-hidden bg-white shadow-[0_24px_44px_-20px_rgb(181_21_90/0.55)] ring-[6px] ring-white outline-none focus-visible:ring-brand-yellow", shape, className)}>
      {product.image_url ? (
        // Signed store photo. next/image would need a remote pattern for every Supabase host.
        <img src={product.image_url} alt={product.name} className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover/shot:scale-110" />
      ) : (
        <ProductArt code={product.code} category={product.category} />
      )}
    </Link>
  );
}

const PERKS = [
  { icon: Banknote, title: "Cash on delivery", body: "Pay the rider when it arrives.", tone: "bg-bl-mint text-[#0f9d78]" },
  { icon: RefreshCw, title: "Easy replacement", body: "If anything arrives damaged.", tone: "bg-bl-lilac text-[#7c4dde]" },
  { icon: PackageCheck, title: "Track your order", body: "Check it any time with your number.", tone: "bg-bl-peach text-[#e8641c]" },
  { icon: Gift, title: "Gift-ready picks", body: "Cards, tags, ribbons and boxes.", tone: "bg-bl-candy text-[#d6246e]" },
] as const;

const STEPS = [
  { n: "1", title: "Pick your pretties", body: "Search or browse a department. The price on the card is the price you pay.", icon: Heart },
  { n: "2", title: "Leave your number", body: "Add your name, phone and address at checkout. No account needed.", icon: Sparkles },
  { n: "3", title: "Pay on delivery", body: "The rider brings it to your door and you pay in cash.", icon: Truck },
] as const;

const WORDS = ["Skincare", "Hair clips", "Nails", "Jewellery", "Stationery", "Gifts", "Bags", "Scrunchies", "Journals", "Charms"];

/** Spreads a list across its departments so a short row of it is not all one kind of thing. */
function varied(products: StoreProduct[], limit: number): StoreProduct[] {
  const groups = new Map<string, StoreProduct[]>();
  for (const product of products) groups.set(product.category, [...(groups.get(product.category) ?? []), product]);
  const lists = [...groups.entries()].sort((a, b) => deptOrder(a[0], b[0])).map(([, list]) => list);
  const out: StoreProduct[] = [];
  for (let round = 0; out.length < limit && lists.some((list) => list.length > round); round += 1) {
    for (const list of lists) if (list[round] && out.length < limit) out.push(list[round]);
  }
  return out;
}

export function BlushHome({ products, categories, sales, name }: { products: StoreProduct[]; categories: StoreCategory[]; sales: StoreSale[]; name: string }) {
  const ready = products.filter((product) => product.stock_qty > 0);
  const soon = products.filter((product) => product.stock_qty < 1);
  const depts = categories.filter((item) => item.count > 0).sort((a, b) => deptOrder(a.name, b.name));
  const withPhoto = ready.filter((product) => product.image_url);
  const firstOf = (category: string) => withPhoto.find((product) => product.category === category) ?? ready.find((product) => product.category === category);
  const hero = [firstOf("Skincare & Face"), firstOf("Makeup & Tools"), firstOf("Hair Care")].filter((product): product is StoreProduct => !!product);
  const cheapest = products.length ? Math.min(...products.map((product) => product.sell_price)) : 0;
  const picks = varied(ready, 12);
  const sale = sales[0] ?? null;
  const bands = PRICE_BANDS.map((band) => ({ band, count: products.filter((p) => (band.min == null || p.sell_price >= band.min) && (band.max == null || p.sell_price <= band.max)).length })).filter((item) => item.count > 0);
  const spotlight = (["Skincare & Face", "Hair Care", "Makeup & Tools"] as const).map((dept) => ({ dept, items: ready.filter((product) => product.category === dept).slice(0, 4) })).filter((item) => item.items.length >= 2);
  const next = varied(soon, 12);

  return (
    <div className="overflow-x-clip">
      {/* ---------- hero ---------- */}
      <section className="relative">
        <span aria-hidden className="bl-blob absolute -top-24 -right-32 -z-10 size-[34rem] bg-[radial-gradient(circle_at_30%_30%,var(--color-bl-candy),var(--color-bl-lilac))] opacity-80 blur-[2px]" />
        <span aria-hidden className="bl-blob absolute top-[28rem] -left-40 -z-10 size-[26rem] bg-bl-peach opacity-70" style={{ animationDelay: "-5s" }} />
        <div className="store-wrap grid items-center gap-10 pt-8 pb-6 md:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pt-16">
          <div className="relative z-10">
            <p className="bl-in inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-extrabold text-bl-berry shadow-[inset_0_0_0_1.5px_rgb(255_95_162/0.3)]" style={{ "--d": "60ms" } as React.CSSProperties}>
              <span aria-hidden className="bl-sparkle bl-twinkle text-brand-yellow" /> Made for girls and teens
            </p>
            <h1 className="bl-in mt-5 font-serif text-[2.9rem] leading-[0.98] sm:text-6xl lg:text-[4.6rem]" style={{ "--d": "140ms" } as React.CSSProperties}>
              Little things that make you feel{" "}
              <span className="bl-script relative inline-block text-[1.2em] text-brand-yellow">
                pretty
                <svg aria-hidden viewBox="0 0 200 14" preserveAspectRatio="none" className="absolute -bottom-1 left-0 h-3 w-full text-bl-candy"><path d="M2 9c20-9 38-9 58-1s38 8 58 0 38-8 58-1 20 3 22 3" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg>
              </span>
              .
            </h1>
            <p className="bl-in mt-6 max-w-lg text-base leading-relaxed text-brand-ink/70 md:text-lg" style={{ "--d": "240ms" } as React.CSSProperties}>
              Skincare minis, hair accessories, jewellery, stationery and gifts, picked in soft pastels. Order in a minute and pay the rider when it arrives.
            </p>
            <div className="bl-in mt-8 flex flex-wrap items-center gap-3" style={{ "--d": "340ms" } as React.CSSProperties}>
              <Link href="/shop" className="bl-btn h-[3.25rem] px-8 text-base">Shop now <ArrowRight aria-hidden className="size-4.5" /></Link>
              <Link href="/categories" className="bl-btn-soft h-[3.25rem]">Browse categories</Link>
            </div>
            <dl className="bl-in mt-9 flex flex-wrap gap-x-9 gap-y-4" style={{ "--d": "440ms" } as React.CSSProperties}>
              <div><dt className="text-xs font-bold tracking-wide text-brand-ink/55 uppercase">Pretty things</dt><dd className="font-serif text-2xl tabular-nums">{products.length}</dd></div>
              <div><dt className="text-xs font-bold tracking-wide text-brand-ink/55 uppercase">Departments</dt><dd className="font-serif text-2xl tabular-nums">{depts.length}</dd></div>
              {cheapest > 0 && <div><dt className="text-xs font-bold tracking-wide text-brand-ink/55 uppercase">Prices from</dt><dd className="font-serif text-2xl tabular-nums">Rs {cheapest}</dd></div>}
            </dl>
          </div>

          <div className="relative mx-auto h-[26rem] w-full max-w-[34rem] sm:h-[32rem] lg:h-[35rem]" aria-hidden={hero.length === 0}>
            {hero[0] && <Shot product={hero[0]} shape="rounded-t-[999px] rounded-b-[2.5rem]" className="bl-in absolute top-0 left-[18%] h-[72%] w-[52%]" />}
            {hero[1] && <Shot product={hero[1]} shape="rounded-full" className="bl-in bl-float absolute right-0 bottom-[18%] size-[40%]" />}
            {hero[2] && <Shot product={hero[2]} shape="rounded-[2.2rem]" className="bl-in bl-float-slow absolute bottom-0 left-0 size-[38%]" />}
            {cheapest > 0 && (
              <span className="bl-float absolute top-[12%] right-[2%] z-10 grid place-items-center rounded-3xl bg-white px-4 py-2.5 text-center shadow-[0_18px_34px_-16px_rgb(181_21_90/0.6)]" style={{ "--r": "6deg" } as React.CSSProperties}>
                <span className="text-[10px] font-extrabold tracking-widest text-bl-berry uppercase">From</span>
                <Price amount={cheapest} className="font-serif text-2xl" />
              </span>
            )}
            <span className="absolute bottom-[3%] left-[46%] z-10 grid size-28 place-items-center">
              <svg viewBox="0 0 120 120" className="bl-spin-slow absolute inset-0 size-full">
                <defs><path id="bl-circle" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs>
                <text className="fill-bl-berry text-[11.5px] font-extrabold tracking-[0.2em] uppercase"><textPath href="#bl-circle">cash on delivery · pretty picks · </textPath></text>
              </svg>
              <span className="grid size-14 place-items-center rounded-full bg-brand-yellow text-white shadow-lg"><Heart aria-hidden className="size-6 fill-white" /></span>
            </span>
            <span aria-hidden className="bl-sparkle bl-twinkle absolute top-[4%] left-[8%] text-3xl text-brand-yellow" />
            <span aria-hidden className="bl-sparkle bl-twinkle absolute top-[46%] right-[0%] text-xl text-[#7c4dde]" style={{ animationDelay: "0.8s" }} />
            <span aria-hidden className="bl-sparkle bl-twinkle absolute bottom-[34%] left-[36%] text-2xl text-[#e8641c]" style={{ animationDelay: "1.5s" }} />
          </div>
        </div>
      </section>

      {/* ---------- perks ---------- */}
      <section className="store-wrap mt-10 md:mt-14" aria-label="Why shop here">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {PERKS.map((perk, index) => (
            <Reveal key={perk.title} delay={index * 80}>
              <div className="group/perk flex h-full items-center gap-3 rounded-3xl bg-white p-3.5 shadow-[0_0_0_1px_rgb(181_21_90/0.07),0_10px_24px_-18px_rgb(181_21_90/0.5)] transition-transform duration-300 hover:-translate-y-1 md:p-4">
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl transition-transform duration-300 group-hover/perk:rotate-6 group-hover/perk:scale-110 md:size-12", perk.tone)}><perk.icon aria-hidden className="size-5.5" /></span>
                <span className="min-w-0"><span className="block text-[13px] leading-tight font-extrabold md:text-sm">{perk.title}</span><span className="mt-0.5 block text-xs leading-snug text-brand-ink/60">{perk.body}</span></span>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- categories ---------- */}
      {depts.length > 0 && (
        <section className={SECTION}>
          <Reveal><Head eyebrow="Shop by category" title="Find your" script="favourites" href="/categories" label="All categories" /></Reveal>
          <div className="mt-6">
            <Rail label="Categories" className="gap-4 sm:gap-6">
              {depts.map((dept, index) => {
                const meta = deptOf(dept.name);
                return (
                  <Reveal key={dept.name} delay={Math.min(index, 8) * 55} className="shrink-0">
                    <Link href={shopHref({ category: dept.name })} className="group/cat grid w-[6.6rem] justify-items-center gap-2.5 text-center outline-none sm:w-32">
                      <span className="relative grid size-[6.1rem] place-items-center rounded-full shadow-[inset_0_-8px_16px_rgb(255_255_255/0.5),0_14px_24px_-14px_rgb(181_21_90/0.5)] ring-4 ring-white transition-all duration-500 group-hover/cat:-translate-y-1.5 group-hover/cat:rotate-[8deg] group-hover/cat:scale-105 group-focus-visible/cat:ring-brand-yellow sm:size-[7.4rem]" style={{ background: `radial-gradient(circle at 30% 25%, #fff, ${meta.tone} 62%)`, color: meta.deep }}>
                        <DeptGlyph category={dept.name} className="size-9 transition-transform duration-500 group-hover/cat:scale-110 sm:size-11" strokeWidth={1.7} />
                        <span aria-hidden className="bl-sparkle bl-twinkle absolute top-1.5 right-2 text-[0.7rem]" />
                      </span>
                      <span className="text-[13px] leading-tight font-extrabold">{dept.name}</span>
                      <span className="-mt-1.5 text-[11px] font-semibold text-brand-ink/50">{dept.count} items</span>
                    </Link>
                  </Reveal>
                );
              })}
            </Rail>
          </div>
        </section>
      )}

      {/* ---------- sale ---------- */}
      {sale && (
        <section className="store-wrap mt-8 md:mt-12">
          <Reveal>
            <Link href={`/sale/${sale.slug}`} className="group/sale relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[2rem] bg-[linear-gradient(120deg,var(--color-brand-yellow),color-mix(in_oklab,var(--color-brand-yellow)_55%,#ff8a5c))] px-6 py-6 text-white shadow-[0_24px_44px_-22px_var(--color-brand-yellow)] md:px-10 md:py-8">
              <span aria-hidden className="bl-blob absolute -top-12 -right-10 size-44 bg-white/15" />
              <span className="relative"><span className="block text-xs font-extrabold tracking-[0.18em] uppercase text-white/80">On sale now</span><span className="mt-1 block font-serif text-3xl md:text-4xl">{sale.title}</span>{sale.blurb && <span className="mt-1 block max-w-xl text-sm text-white/90">{sale.blurb}</span>}</span>
              <span className="relative inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-bl-berry transition-transform duration-300 group-hover/sale:translate-x-1">See the sale <ArrowRight aria-hidden className="size-4" /></span>
            </Link>
          </Reveal>
        </section>
      )}

      {/* ---------- picks ---------- */}
      {picks.length > 0 && (
        <section className={SECTION}>
          <Reveal><Head eyebrow="Ready to ship" title="Glow-up" script="picks" href="/shop?stock=1" label="See all ready now" /></Reveal>
          <div className="mt-5">
            <Rail label="Glow-up picks">
              {picks.map((product) => <BlushCard key={product.code} product={product} className="w-[10.6rem] shrink-0 sm:w-[13.5rem]" />)}
            </Rail>
          </div>
        </section>
      )}

      {/* ---------- price ladder ---------- */}
      {bands.length > 1 && (
        <section className={SECTION}>
          <Reveal><Head eyebrow="Shop by price" title="Pretty and" script="pocket-friendly" /></Reveal>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {bands.map(({ band, count }, index) => {
              const tones = ["bg-bl-candy text-[#d6246e]", "bg-bl-lilac text-[#7c4dde]", "bg-bl-peach text-[#e8641c]", "bg-bl-mint text-[#0f9d78]"];
              return (
                <Reveal key={band.key} delay={index * 80}>
                  <Link href={bandHref(band)} className={cn("group/band relative grid h-full min-h-36 content-between overflow-hidden rounded-[1.75rem] p-5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_36px_-20px_rgb(181_21_90/0.55)]", tones[index % tones.length])}>
                    <span aria-hidden className="bl-sparkle bl-twinkle absolute top-4 right-4 text-xl opacity-60" />
                    <span className="text-xs font-extrabold tracking-wide uppercase opacity-80">{band.label}</span>
                    <span><span className="block font-serif text-5xl leading-none transition-transform duration-300 group-hover/band:scale-110 md:text-6xl" style={{ transformOrigin: "left bottom" }}>{band.big}</span><span className="mt-1.5 block text-xs font-bold opacity-75">{count} {count === 1 ? "item" : "items"}</span></span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* ---------- word band ---------- */}
      <div aria-hidden className="mt-16 overflow-hidden border-y border-brand-yellow/20 bg-white/60 py-4 md:mt-24">
        <div className="bl-marquee [animation-duration:46s]">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {[...WORDS, ...WORDS].map((word, index) => (
                <span key={`${copy}-${index}`} className="flex items-center whitespace-nowrap">
                  <span className="bl-script px-7 text-4xl text-bl-berry/80 md:text-5xl">{word}</span>
                  <span className="bl-sparkle text-xl text-brand-yellow" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ---------- spotlights ---------- */}
      {spotlight.map(({ dept, items }, index) => {
        const meta = deptOf(dept);
        return (
          <section key={dept} className={SECTION}>
            <div className={cn("grid gap-5 lg:gap-8", index % 2 === 1 ? "lg:grid-cols-[1fr_19rem]" : "lg:grid-cols-[19rem_1fr]")}>
              <Reveal className={cn(index % 2 === 1 && "lg:order-2")}>
                <div className="relative isolate flex h-full min-h-64 flex-col justify-between overflow-hidden rounded-[2rem] p-7" style={{ background: `linear-gradient(160deg, ${meta.tone}, color-mix(in oklab, ${meta.tone} 70%, ${meta.deep}))` }}>
                  <span aria-hidden className="bl-blob absolute -right-14 -bottom-14 -z-10 size-52 bg-white/45" />
                  <span aria-hidden className="bl-sparkle bl-twinkle absolute top-6 right-7 text-2xl" style={{ color: meta.deep }} />
                  <span className="grid size-14 place-items-center rounded-full bg-white shadow-md" style={{ color: meta.deep }}><DeptGlyph category={dept} className="size-7" strokeWidth={1.7} /></span>
                  <div>
                    <h3 className="font-serif text-3xl leading-tight">{dept}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-brand-ink/70">{meta.blurb}</p>
                    <Link href={shopHref({ category: dept })} className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold transition-transform duration-300 hover:translate-x-1" style={{ color: meta.deep }}>Shop {dept} <ArrowRight aria-hidden className="size-4" /></Link>
                  </div>
                </div>
              </Reveal>
              <BlushGrid products={items} wide className="lg:grid-cols-4 xl:grid-cols-4" />
            </div>
          </section>
        );
      })}

      {/* ---------- arriving soon ---------- */}
      {next.length > 0 && (
        <section className={SECTION}>
          <Reveal><Head eyebrow="Peek ahead" title="Arriving" script="soon" href="/shop?category=Jewelry%20%26%20Charms" label="See jewellery" /></Reveal>
          <div className="mt-5">
            <Rail label="Arriving soon">
              {next.map((product) => <BlushCard key={product.code} product={product} className="w-[10.6rem] shrink-0 sm:w-[13.5rem]" />)}
            </Rail>
          </div>
        </section>
      )}

      {/* ---------- cosmetics teaser ---------- */}
      <section className={SECTION}>
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-[2.25rem] bg-[linear-gradient(135deg,var(--color-bl-candy),var(--color-bl-lilac))] px-6 py-12 text-center md:px-16 md:py-16">
            <span aria-hidden className="bl-blob absolute -top-16 -left-16 -z-10 size-64 bg-white/40" />
            <span aria-hidden className="bl-blob absolute -right-20 -bottom-24 -z-10 size-72 bg-white/30" style={{ animationDelay: "-6s" }} />
            <span aria-hidden className="bl-float absolute top-8 left-[9%] text-[#d6246e]"><Heart className="size-8 fill-current" /></span>
            <span aria-hidden className="bl-float-slow absolute right-[11%] bottom-10 text-[#7c4dde]"><Sparkles className="size-9" /></span>
            <p className="eyebrow">Beauty corner</p>
            <h2 className="mx-auto mt-2 max-w-2xl font-serif text-3xl leading-tight md:text-5xl">Makeup and skincare formulas are <span className="bl-script text-[1.2em] text-brand-yellow">on their way</span></h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-brand-ink/70 md:text-base">Lip gloss, cleansers, sunscreen and more. We only list a formula once it has been checked, so they land a little slower than the hair clips. Until then, the tools, masks and patches are ready to ship.</p>
            <Link href={shopHref({ category: "Skincare & Face" })} className="bl-btn mt-7">Shop skincare tools</Link>
          </div>
        </Reveal>
      </section>

      {/* ---------- how it works ---------- */}
      <section className={SECTION}>
        <Reveal><Head eyebrow="How it works" title="Easy as" script="one, two, three" /></Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-3 md:gap-6">
          {STEPS.map((step, index) => (
            <Reveal key={step.n} delay={index * 100}>
              <div className="relative h-full rounded-[1.75rem] bg-white p-6 pt-9 shadow-[0_0_0_1px_rgb(181_21_90/0.07),0_14px_28px_-20px_rgb(181_21_90/0.5)]">
                <span className="absolute -top-5 left-6 grid size-11 place-items-center rounded-full bg-brand-yellow font-serif text-xl text-white shadow-[0_10px_18px_-8px_var(--color-brand-yellow)]">{step.n}</span>
                <step.icon aria-hidden className="absolute top-5 right-5 size-6 text-bl-candy" />
                <h3 className="font-serif text-xl">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-brand-ink/65">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-10 text-center"><Link href="/shop" className="bl-btn">Start shopping at {name}</Link></Reveal>
      </section>
    </div>
  );
}
