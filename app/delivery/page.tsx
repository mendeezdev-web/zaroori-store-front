import Link from "next/link";

import { PageIntro } from "@/components/store/page-intro";
import { PolicyPage } from "@/components/store/policy-page";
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
    <div className="store-wrap py-12 md:py-16">
      <PageIntro
        eyebrow="Delivery"
        title="Wallet, card, or cash at the door."
        lede="Delivery is across Pakistan, to the address you write at checkout. We do not quote a day we cannot keep."
      />
      <ol className="mt-14 grid gap-8 md:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.n} className="border-t border-brand-ink/15 pt-4">
            <p className="text-[11px] font-medium tracking-[0.16em] text-brand-ink/40">{step.n}</p>
            <h2 className="mt-2 font-serif text-2xl tracking-tight">{step.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-brand-ink/65">{step.body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-12 max-w-xl text-sm leading-relaxed text-brand-ink/60">
        JazzCash, EasyPaisa, and card are recorded on the order. This page does not charge the wallet or the card. Cash is paid to the rider.
      </p>
      <Link href="/checkout" className="mt-6 inline-flex h-12 items-center rounded-full bg-brand-yellow px-6 text-sm font-semibold text-brand-ink">
        Go to checkout
      </Link>
    </div>
  );
}
