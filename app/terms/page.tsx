import { PageIntro } from "@/components/store/page-intro";

export const metadata = { title: "Terms · Zaroori" };

export default function TermsPage() {
  return (
    <div className="store-wrap py-12 md:py-16">
      <PageIntro
        eyebrow="Terms"
        title="The price on the page is the price."
        lede="Amounts are in rupees. Placing an order takes those pieces off the shelf."
      />
      <div className="mt-14 grid max-w-3xl gap-8 text-sm leading-relaxed text-brand-ink/70">
        <p>JazzCash, EasyPaisa, and card are recorded on the order. This site does not charge the wallet or the card. We pack those orders after someone on the team confirms the payment. Cash on delivery is paid to the rider, then marked paid.</p>
        <p>An order that has not been delivered can be cancelled. The pieces go back on the shelf.</p>
      </div>
    </div>
  );
}
