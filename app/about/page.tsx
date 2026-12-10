import Link from "next/link";

import { PageIntro } from "@/components/store/page-intro";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "About · Zaroori" };

export default function AboutPage() {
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
          <p className="mt-3 text-[15px] leading-relaxed text-brand-ink/65">Add a piece to the cart, leave your name, phone, and address, then choose JazzCash, EasyPaisa, card, or cash on delivery.</p>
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
