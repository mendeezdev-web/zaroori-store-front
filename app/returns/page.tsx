import Link from "next/link";

import { PROSE } from "@/components/store/plain-text";
import { PolicyPage, ReadingPage } from "@/components/store/policy-page";
import { policyText } from "@/lib/server/store-content";

export const metadata = { title: "Returns · Zaroori" };

export default async function ReturnsPage() {
  // The store's own wording, when it has been written in the dashboard, replaces the built-in text.
  const custom = await policyText("returns");
  if (custom) return <PolicyPage title="Returns" body={custom} />;

  return (
    <ReadingPage
      eyebrow="Returns"
      title="Tell us on the phone you left."
      lede="There is no return form. Use the phone number on the order."
    >
      <div className={PROSE}>
        <p>Before the order is packed, ask us to cancel it. The pieces go back on the shelf.</p>
        <p>If a piece arrives wrong or damaged, say so within 7 days of delivery, with the order number. We replace the piece or return what you paid.</p>
        <p>
          The number and the phone go on the <Link href="/order" className="text-link text-brand-ink">order page</Link>.
        </p>
      </div>
    </ReadingPage>
  );
}
