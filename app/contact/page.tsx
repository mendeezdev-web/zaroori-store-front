import { Tag, Truck } from "lucide-react";

import { PageIntro } from "@/components/store/page-intro";
import { ContactForm } from "@/components/store/contact-form";

export const metadata = { title: "Contact · Zaroori" };

export default function ContactPage() {
  return (
    <div className="store-wrap py-12 md:py-16">
      <PageIntro
        eyebrow="Contact"
        title="The phone on your order is how we reach you."
        lede="There is no public call centre on this site. Leave a note here and it travels with your cart to checkout, next to your name and address."
      />
      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-10">
        <aside className="panel p-5 text-sm leading-relaxed text-brand-ink/70 sm:p-8">
          <p className="eyebrow">Before you write</p>
          <ul className="mt-5 grid gap-5">
            <li className="flex items-start gap-4">
              <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-ink/5 text-brand-ink">
                <Tag className="size-[18px]" />
              </span>
              <p className="pt-0.5">Questions about a price are answered by the number on the product page.</p>
            </li>
            <li className="flex items-start gap-4">
              <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-ink/5 text-brand-ink">
                <Truck className="size-[18px] rtl:-scale-x-100" />
              </span>
              <p className="pt-0.5">Questions about when it arrives are answered on the delivery page: we pack after payment, and we call the number you leave.</p>
            </li>
          </ul>
        </aside>
        <ContactForm />
      </div>
    </div>
  );
}
