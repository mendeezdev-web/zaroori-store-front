import { PROSE } from "@/components/store/plain-text";
import { PolicyPage, ReadingPage } from "@/components/store/policy-page";
import { policyText } from "@/lib/server/store-content";

export const metadata = { title: "Terms · Zaroori" };

export default async function TermsPage() {
  // The store's own wording, when it has been written in the dashboard, replaces the built-in text.
  const custom = await policyText("terms");
  if (custom) return <PolicyPage title="Terms" body={custom} />;

  return (
    <ReadingPage
      eyebrow="Terms"
      title="The price on the page is the price."
      lede="Amounts are in rupees. Placing an order takes those pieces off the shelf."
    >
      <div className={PROSE}>
        <p>Every order is cash on delivery. This site does not charge anything online. The cash is paid to the rider, then the order is marked paid.</p>
        <p>An order that has not been delivered can be cancelled. The pieces go back on the shelf.</p>
      </div>
    </ReadingPage>
  );
}
