import Link from "next/link";

import { PROSE } from "@/components/store/plain-text";
import { PolicyPage, ReadingPage } from "@/components/store/policy-page";
import { policyText } from "@/lib/server/store-content";

export const metadata = { title: "Returns" };

export default async function ReturnsPage() {
  // The store's own wording, when it has been written in the dashboard, replaces the built-in text.
  const custom = await policyText("returns");
  if (custom) return <PolicyPage title="Returns" body={custom} />;

  return (
    <ReadingPage
      eyebrow="Returns"
      title="Ask from the order page."
      lede="Look your order up with its number and the phone on it."
    >
      <div className={PROSE}>
        <p>Before the order is packed, <Link href="/contact" className="text-link text-brand-ink">ask us to cancel it</Link>. The pieces go back on the shelf.</p>
        <p>If a piece arrives wrong or damaged, say so within 7 days of delivery. We replace the piece or return what you paid.</p>
        <p>
          Once your order has been sent, the <Link href="/order" className="text-link text-brand-ink">order page</Link> has an &quot;Ask for a return&quot; link. Pick the pieces, say what is wrong, and choose a refund or a replacement. We then contact you on your phone.
        </p>
      </div>
    </ReadingPage>
  );
}
