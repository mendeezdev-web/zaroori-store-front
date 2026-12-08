import Link from "next/link";

import { PageIntro } from "@/components/store/page-intro";

export const metadata = { title: "Returns · Zaroori" };

export default function ReturnsPage() {
  return (
    <div className="store-wrap py-12 md:py-16">
      <PageIntro
        eyebrow="Returns"
        title="Tell us on the phone you left."
        lede="There is no return form. Use the phone number on the order."
      />
      <div className="mt-14 grid max-w-3xl gap-8 text-sm leading-relaxed text-brand-ink/70">
        <p>Before the order is packed, ask us to cancel it. The pieces go back on the shelf.</p>
        <p>If a piece arrives wrong or damaged, say so within 7 days of delivery, with the order number. We replace the piece or return what you paid.</p>
        <p>
          The number and the phone go on the <Link href="/order" className="underline decoration-brand-yellow decoration-2 underline-offset-4">order page</Link>.
        </p>
      </div>
    </div>
  );
}
