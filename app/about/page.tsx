import Link from "next/link";

import { PageIntro } from "@/components/store/page-intro";

export const metadata = { title: "About · Zaroori" };

export default function AboutPage() {
  return (
    <div className="store-wrap py-12 md:py-16">
      <PageIntro
        eyebrow="About"
        title="A shop for the house, not a catalogue of everything."
        lede="Zaroori sells a short list of household essentials. The price on the page is the sell price. If a product is not active in the workshop, it is not on this site."
      />
      <div className="mt-14 grid gap-10 md:grid-cols-3">
        <article>
          <h2 className="font-serif text-2xl tracking-tight">What we sell</h2>
          <p className="mt-3 text-sm leading-relaxed text-brand-ink/65">Kitchen, cleaning, storage, and personal care. Pieces a home uses, priced in rupees.</p>
        </article>
        <article>
          <h2 className="font-serif text-2xl tracking-tight">What stays off the site</h2>
          <p className="mt-3 text-sm leading-relaxed text-brand-ink/65">Buy prices, vendors, and margins live in the team dashboard. Customers never see them.</p>
        </article>
        <article>
          <h2 className="font-serif text-2xl tracking-tight">How an order starts</h2>
          <p className="mt-3 text-sm leading-relaxed text-brand-ink/65">Add a piece to the cart, leave your name, phone, and address, then choose JazzCash, EasyPaisa, card, or cash on delivery.</p>
        </article>
      </div>
      <Link href="/shop" className="mt-12 inline-flex h-12 items-center rounded-full bg-brand-ink px-6 text-sm font-medium text-white">
        Shop the range
      </Link>
    </div>
  );
}
