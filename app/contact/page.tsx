import { Mail, MapPin, MessageCircle, Phone, Tag, Truck } from "lucide-react";

import { PageIntro } from "@/components/store/page-intro";
import { ContactForm } from "@/components/store/contact-form";
import { storeDetails } from "@/lib/server/store-content";
import { waLink, waNumber } from "@/lib/store/checks";

export const metadata = { title: "Contact" };

export default async function ContactPage() {
  // Only what the owner has entered in the dashboard is shown. WhatsApp appears when the phone is a Pakistani mobile.
  const { contactPhone, contactEmail, address } = await storeDetails();
  const whatsapp = waNumber(contactPhone);
  const ways = [
    whatsapp && { icon: MessageCircle, label: "WhatsApp us", href: waLink(whatsapp, "Assalam o alaikum, I have a question.") },
    contactPhone && { icon: Phone, label: contactPhone, href: `tel:${contactPhone.replace(/[^0-9+]/g, "")}` },
    contactEmail && { icon: Mail, label: contactEmail, href: `mailto:${contactEmail}` },
  ].filter((way) => !!way);

  return (
    <div className="store-wrap py-12 md:py-16">
      <PageIntro
        eyebrow="Contact"
        title="The phone on your order is how we reach you."
        lede="Write to us here and we will reply on the phone number you leave."
      />
      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-10">
        <aside className="panel p-5 text-sm leading-relaxed text-brand-ink/70 sm:p-8">
          {(ways.length > 0 || address) && (
            <div className="mb-7 border-b border-brand-ink/10 pb-6">
              <p className="eyebrow">Reach us</p>
              <ul className="mt-4 grid gap-3">
                {ways.map((way) => (
                  <li key={way.href}>
                    <a href={way.href} className="flex items-center gap-3 font-medium text-brand-ink hover:underline">
                      <way.icon aria-hidden className="size-[18px] shrink-0" />
                      <span className="min-w-0 break-all">{way.label}</span>
                    </a>
                  </li>
                ))}
                {address && (
                  <li className="flex items-start gap-3">
                    <MapPin aria-hidden className="mt-0.5 size-[18px] shrink-0" />
                    <span className="whitespace-pre-line">{address}</span>
                  </li>
                )}
              </ul>
            </div>
          )}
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
              <p className="pt-0.5">Delivery is explained on the delivery page. You pay the rider in cash, and we use the number on your order if we need you.</p>
            </li>
          </ul>
        </aside>
        <ContactForm />
      </div>
    </div>
  );
}
