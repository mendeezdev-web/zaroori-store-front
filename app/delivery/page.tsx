import Link from "next/link";

import { PageIntro } from "@/components/store/page-intro";
import { PolicyPage } from "@/components/store/policy-page";
import { buttonVariants } from "@/components/ui/button";
import { policyText } from "@/lib/server/store-content";

export const metadata = { title: "Delivery · Zaroori" };

const STEPS = [
  { n: "01", title: "You choose", body: "Pick from the range. The cart keeps the pieces in this browser until you check out." },
  { n: "02", title: "You pay", body: "Checkout asks for a name, a phone number, and an address, then JazzCash, EasyPaisa, card, or cash on delivery." },
  { n: "03", title: "We pack", body: "A wallet or card order waits until the payment is confirmed. Cash is collected by the rider. We use the phone number on the order if we need to reach you." },
];

export default async function DeliveryPage() {
  // The store's own wording, when it has been written in the dashboard, replaces the built-in text.
  const custom = await policyText("delivery");
  if (custom) return <PolicyPage title="Delivery" body={custom} />;

  return (
    <div className="store-wrap py-10 md:py-16">
      <PageIntro
        eyebrow="Delivery"
        title="Wallet, card, or cash at the door."
        lede="Delivery is across Pakistan, to the address you write at checkout. We do not quote a day we cannot keep."
      />
      <ol className="mt-12 grid gap-4 md:mt-16 md:grid-cols-3 md:gap-5">
        {STEPS.map((step) => (
          <li key={step.n} className="panel p-6 md:p-8">
            <p className="grid size-11 place-items-center rounded-full bg-brand-yellow text-[13px] font-semibold tabular-nums text-brand-ink">{step.n}</p>
            <h2 className="mt-5 font-serif text-2xl tracking-tight">{step.title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-brand-ink/65">{step.body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-col items-start gap-6 border-t border-brand-ink/10 pt-8 md:mt-14 md:flex-row md:items-center md:justify-between md:pt-10">
        <p className="max-w-xl text-[15px] leading-relaxed text-brand-ink/65">
          JazzCash, EasyPaisa, and card are recorded on the order. This page does not charge the wallet or the card. Cash is paid to the rider.
        </p>
        <Link href="/checkout" className={buttonVariants({ variant: "brand", size: "lg" })}>
          Go to checkout
        </Link>
      </div>
    </div>
  );
}
