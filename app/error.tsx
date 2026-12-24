"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

/** Anything that breaks while a page is drawn ends here, in plain words. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="mx-auto max-w-xl px-5 py-20 text-center">
      <h1 className="font-serif text-4xl tracking-tight">Something went wrong.</h1>
      <p className="mt-4 text-sm leading-relaxed text-brand-ink/65">Your cart is safe. Please try again.</p>
      <Button type="button" variant="brand" size="lg" className="mt-6" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
