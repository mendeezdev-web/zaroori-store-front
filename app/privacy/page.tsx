import { PROSE } from "@/components/store/plain-text";
import { PolicyPage, ReadingPage } from "@/components/store/policy-page";
import { policyText } from "@/lib/server/store-content";
import { storeExtras } from "@/lib/server/store-extras";

export const metadata = { title: "Privacy" };

export default async function PrivacyPage() {
  // The store's own wording, when it has been written in the dashboard, replaces the built-in text.
  const custom = await policyText("privacy");
  if (custom) return <PolicyPage title="Privacy" body={custom} />;

  const { pixels } = await storeExtras();
  const adCompanies = [pixels.meta && "Meta (Facebook and Instagram)", pixels.ga4 && "Google", pixels.tiktok && "TikTok"].filter(Boolean);

  return (
    <ReadingPage
      eyebrow="Privacy"
      title="The order is the record."
      lede="Checkout asks for a name, a phone number, and an address, and an email if you want order updates. That is what we keep, with the products and the payment method you picked."
    >
      <div className={PROSE}>
        <p>A message sent from the contact page, or a request to be told when something is back, reaches our team with the name and phone you typed, so we can reply.</p>
        <p>Staff who pack orders can read those fields. Buy prices, vendors, and margins stay on the team dashboard and are not on this site.</p>
        <p>If you fill in the checkout and do not finish, the name, phone, address and cart you entered are kept so the team can ask whether you still want the order.</p>
        <p>To stop fake orders and guessing at order numbers, we count tries against a scrambled form of your internet address and phone number. The counts are cleared after a few days.</p>
        <p>We count visits to the site with a random number kept in your browser tab. It records which pages were opened, the site you came from, the campaign named in the link you followed, and the city your network reports. It does not carry your name, phone, or address.</p>
        <p>If you give an email at checkout we use it to send updates about that order. If you send a transaction number after paying, it is kept on the order so we can match your payment. A review you write shows the name you typed, once we have read it.</p>
        {adCompanies.length > 0 && (
          <p>This site also loads measuring code from {adCompanies.join(", ")}. Those companies set their own cookies and learn which pages you opened, when you add to the cart, and when you order, so we can see whether our adverts work. Your browser&apos;s tracking protection or an ad blocker stops this without affecting your order.</p>
        )}
        <p>You can order without an account. If you make one, we keep your name, phone, optional email, saved addresses and wishlist, and a scrambled form of your password that cannot be read back. If you leave an email at checkout and do not finish, we may send one reminder. We do not sell this list.</p>
      </div>
    </ReadingPage>
  );
}
