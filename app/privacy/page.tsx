import { PageIntro } from "@/components/store/page-intro";
import { PolicyPage } from "@/components/store/policy-page";
import { policyText } from "@/lib/server/store-content";

export const metadata = { title: "Privacy · Zaroori" };

export default async function PrivacyPage() {
  // The store's own wording, when it has been written in the dashboard, replaces the built-in text.
  const custom = await policyText("privacy");
  if (custom) return <PolicyPage title="Privacy" body={custom} />;

  return (
    <div className="store-wrap py-12 md:py-16">
      <PageIntro
        eyebrow="Privacy"
        title="The order is the record."
        lede="Checkout asks for a name, a phone number, and an address. That is what we keep, with the products and the payment method you picked."
      />
      <div className="mt-14 grid max-w-3xl gap-8 text-sm leading-relaxed text-brand-ink/70">
        <p>A note left on the contact page stays in this browser until you check out or clear the cart. It is not sent to us until it rides along on the order.</p>
        <p>Staff who pack orders can read those fields. Buy prices, vendors, and margins stay on the team dashboard and are not on this site.</p>
        <p>If you fill in the checkout and do not finish, the name, phone, address and cart you entered are kept so the team can ask whether you still want the order.</p>
        <p>We count visits to the site with a random number kept in your browser tab. It records which pages were opened and the site you came from. It does not carry your name, phone, or address.</p>
        <p>There is no customer account. To see an order again, use the order number and the same phone. We do not sell this list.</p>
      </div>
    </div>
  );
}
