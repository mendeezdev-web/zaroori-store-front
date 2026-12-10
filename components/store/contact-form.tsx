"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleAlert, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { saveNote } from "@/lib/store/cart";
import { cn } from "@/lib/utils";

const input = cn(fieldClass, "font-normal");
const label = "grid gap-1.5 text-sm font-medium";

type Outcome = { kind: "sent" } | { kind: "kept" } | { kind: "error"; text: string } | null;

/** Sends a message to the store's team. If the store's inbox is not set up yet, the note is kept with the cart instead, as before. */
export function ContactForm() {
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="panel grid gap-4 p-5 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const name = String(data.get("name") ?? "").trim();
        const phone = String(data.get("phone") ?? "").trim();
        const message = String(data.get("message") ?? "").trim();
        const website = String(data.get("website") ?? "");
        setPending(true);
        setOutcome(null);
        fetch("/api/store/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, phone, message, website }) })
          .then(async (response) => {
            const body = (await response.json().catch(() => ({}))) as { error?: string; notReady?: boolean };
            if (response.ok) {
              form.reset();
              setOutcome({ kind: "sent" });
            } else if (body.notReady) {
              saveNote([name, phone, message].filter(Boolean).join(" · "));
              setOutcome({ kind: "kept" });
            } else {
              setOutcome({ kind: "error", text: body.error ?? "Could not send the message. Try again." });
            }
          })
          .catch(() => setOutcome({ kind: "error", text: "Could not send the message. Check your connection and try again." }))
          .finally(() => setPending(false));
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Name
          <input name="name" required maxLength={60} autoComplete="name" className={input} />
        </label>
        <label className={label}>
          Phone
          <input name="phone" required minLength={6} maxLength={20} autoComplete="tel" inputMode="tel" className={input} />
        </label>
      </div>
      <label className={label}>
        Message
        <textarea name="message" required maxLength={2000} rows={5} className={cn(input, "h-auto py-3 leading-relaxed")} />
      </label>
      {/* Hidden from people. Robots that fill in every box give themselves away here. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <Button type="submit" size="lg" disabled={pending} className="mt-1 w-full">
        <Send aria-hidden />
        <span>{pending ? "Sending…" : "Send message"}</span>
      </Button>
      {outcome?.kind === "sent" && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl bg-success/8 px-3.5 py-3 text-sm text-brand-ink/80">
          <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          <p>Sent. We will reply on the phone number you left.</p>
        </div>
      )}
      {outcome?.kind === "kept" && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl bg-success/8 px-3.5 py-3 text-sm text-brand-ink/80">
          <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          <p>
            Saved. It will show at <Link href="/checkout" className="text-link text-brand-ink">checkout</Link>.
          </p>
        </div>
      )}
      {outcome?.kind === "error" && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-destructive/8 px-3.5 py-3 text-sm text-destructive">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p>{outcome.text}</p>
        </div>
      )}
    </form>
  );
}
