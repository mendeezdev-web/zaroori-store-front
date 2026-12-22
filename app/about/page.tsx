import Link from "next/link";

import { PageIntro } from "@/components/store/page-intro";
import { buttonVariants } from "@/components/ui/button";
import { storefront } from "@/lib/server/store-catalog";
import { storeStyle } from "@/lib/server/store-extras";

export const metadata = { title: "About" };

export default async function AboutPage() {
  if ((await storeStyle()) === "blush") {
    const shop = await storefront();
    return (
      <div className="store-wrap py-10 md:py-16">
        <PageIntro
          eyebrow="About"
          title={`${shop.name} is a little shop of pretty things.`}
          lede="Hair accessories, skincare tools, jewellery, stationery and gifts for girls and teens. The price on the page is the price you pay."
        />
        <div className="mt-12 grid gap-4 md:mt-16 md:grid-cols-3 md:gap-5">
          <article className="panel p-6 md:p-8">
            <h2 className="font-serif text-2xl tracking-tight">What we sell</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-brand-ink/65">Pastel hair clips and scrunchies, skincare tools and masks, bracelets and charms, pretty pens, diaries and gift wrap.</p>
          </article>
          <article className="panel p-6 md:p-8">
            <h2 className="font-serif text-2xl tracking-tight">Coming soon</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-brand-ink/65">Some things are marked Coming soon. They are on their way and can be ordered once they are in stock. Makeup and skincare formulas are listed only after we have checked them.</p>
          </article>
          <article className="panel p-6 md:p-8">
            <h2 className="font-serif text-2xl tracking-tight">How an order starts</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-brand-ink/65">Add a piece to your bag, leave your name, phone and address, then pay the rider in cash when it arrives.</p>
          </article>
        </div>
        <div className="mt-10 border-t border-brand-ink/10 pt-8 md:mt-14 md:pt-10">
          <Link href="/shop" className="bl-btn">Start shopping</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="store-wrap py-10 md:py-16">
      <PageIntro
        eyebrow="About"
        title="A shop for the house, not a catalogue of everything."
        lede="Zaroori sells a short list of household essentials. The price on the page is the sell price. If a product is not active in the workshop, it is not on this site."
      />
      <div className="mt-12 grid gap-4 md:mt-16 md:grid-cols-3 md:gap-5">
        <article className="panel p-6 md:p-8">
          <h2 className="font-serif text-2xl tracking-tight">What we sell</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-brand-ink/65">Kitchen, cleaning, storage, and personal care. Pieces a home uses, priced in rupees.</p>
        </article>
        <article className="panel p-6 md:p-8">
          <h2 className="font-serif text-2xl tracking-tight">What stays off the site</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-brand-ink/65">Buy prices, vendors, and margins live in the team dashboard. Customers never see them.</p>
        </article>
        <article className="panel p-6 md:p-8">
          <h2 className="font-serif text-2xl tracking-tight">How an order starts</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-brand-ink/65">Add a piece to the cart, leave your name, phone, and address, then pay the rider in cash when it arrives.</p>
        </article>
      </div>
      <div className="mt-10 border-t border-brand-ink/10 pt-8 md:mt-14 md:pt-10">
        <Link href="/shop" className={buttonVariants({ variant: "default", size: "lg" })}>
          Shop the range
        </Link>
      </div>
    </div>
  );
}
