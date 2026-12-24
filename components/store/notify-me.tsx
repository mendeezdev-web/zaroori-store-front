"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { PHONE_HELP, pkMobile } from "@/lib/store/checks";

/** On a sold-out product: leave a number and the team sees the request under Messages in the dashboard. */
export function NotifyMe({ code, name }: { code: string; name: string }) {
  const [state, setState] = useState<"closed" | "open" | "sending" | "sent">("closed");
  const [error, setError] = useState<string | null>(null);

  if (state === "sent") return <p role="status" className="mt-3 rounded-xl bg-success/8 px-3.5 py-2.5 text-sm">Noted. We will message you when it is back.</p>;
  if (state === "closed") {
    return (
      <button type="button" className="text-link mt-3 text-sm" onClick={() => setState("open")}>
        Tell me when it is back
      </button>
    );
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const phone = pkMobile(String(data.get("phone") ?? ""));
    if (!phone) return setError(PHONE_HELP);
    setError(null);
    setState("sending");
    fetch("/api/store/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: data.get("name"), phone, message: `Tell me when this is back in stock: ${name} (${code})`, website: data.get("website") ?? "" }),
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        if (!res.ok) throw new Error(body?.error || "Could not send that. Try again.");
        setState("sent");
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not send that. Try again.");
        setState("open");
      });
  };

  return (
    <form onSubmit={submit} className="mt-3 grid gap-2 text-sm sm:grid-cols-[1fr_1fr_auto]">
      <input name="name" required maxLength={60} autoComplete="name" placeholder="Name" aria-label="Name" className={fieldClass} />
      <input name="phone" required maxLength={20} autoComplete="tel" inputMode="tel" placeholder="Phone" aria-label="Phone" className={fieldClass} />
      {/* Left empty by people; robots fill it in. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <Button type="submit" className="h-11 px-5" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send"}</Button>
      {error && <p role="alert" className="text-destructive sm:col-span-3">{error}</p>}
    </form>
  );
}
