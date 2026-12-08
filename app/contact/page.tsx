import { PageIntro } from "@/components/store/page-intro";
import { ContactForm } from "@/components/store/contact-form";

export const metadata = { title: "Contact · Zaroori" };

export default function ContactPage() {
  return (
    <div className="store-wrap grid gap-12 py-12 md:grid-cols-[minmax(0,42rem)_360px] md:py-16">
      <div>
        <PageIntro
          eyebrow="Contact"
          title="The phone on your order is how we reach you."
          lede="There is no public call centre on this site. Leave a note here and it travels with your cart to checkout, next to your name and address."
        />
        <ContactForm />
      </div>
      <aside className="h-fit rounded-[1.25rem] bg-white p-6 text-sm leading-relaxed text-brand-ink/70">
        <p className="text-[11px] font-medium tracking-[0.16em] text-brand-ink/40 uppercase">Before you write</p>
        <p className="mt-3">Questions about a price are answered by the number on the product page.</p>
        <p className="mt-3">Questions about when it arrives are answered on the delivery page: we pack after payment, and we call the number you leave.</p>
      </aside>
    </div>
  );
}
