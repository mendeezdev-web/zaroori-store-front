"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { saveNote } from "@/lib/store/cart";
import { cn } from "@/lib/utils";

const input = cn(fieldClass, "font-normal");
const label = "grid gap-1.5 text-sm font-medium";

export function ContactForm() {
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="panel grid gap-4 p-5 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const name = String(data.get("name") ?? "").trim();
        const phone = String(data.get("phone") ?? "").trim();
        const message = String(data.get("message") ?? "").trim();
        saveNote([name, phone, message].filter(Boolean).join(" · "));
        setSaved(true);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Name
          <input name="name" required autoComplete="name" className={input} />
        </label>
        <label className={label}>
          Phone
          <input name="phone" required autoComplete="tel" inputMode="tel" className={input} />
        </label>
      </div>
      <label className={label}>
        Message
        <textarea name="message" required rows={5} className={cn(input, "h-auto py-3 leading-relaxed")} />
      </label>
      <button type="submit" className={cn(buttonVariants({ size: "lg" }), "mt-1 w-full")}>
        Save with my cart
      </button>
      {saved && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl bg-success/8 px-3.5 py-3 text-sm text-brand-ink/80">
          <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          <p>
            Saved. It will show at <Link href="/checkout" className="text-link text-brand-ink">checkout</Link>.
          </p>
        </div>
      )}
    </form>
  );
}
