"use client";

import { useState } from "react";
import Link from "next/link";

import { saveNote } from "@/lib/store/cart";

export function ContactForm() {
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="mt-10 grid max-w-lg gap-4"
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
      <label className="grid gap-2 text-sm font-medium">
        Name
        <input name="name" required autoComplete="name" className="h-12 rounded-full border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink" />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Phone
        <input name="phone" required autoComplete="tel" inputMode="tel" className="h-12 rounded-full border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink" />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Message
        <textarea name="message" required rows={4} className="rounded-2xl border border-brand-ink/10 bg-white px-4 py-3 font-normal outline-none focus:border-brand-ink" />
      </label>
      <button type="submit" className="h-12 rounded-full bg-brand-ink text-sm font-medium text-white">
        Save with my cart
      </button>
      {saved && (
        <p className="text-sm text-brand-ink/70">
          Saved. It will show at <Link href="/checkout" className="underline decoration-brand-yellow decoration-2 underline-offset-4">checkout</Link>.
        </p>
      )}
    </form>
  );
}
