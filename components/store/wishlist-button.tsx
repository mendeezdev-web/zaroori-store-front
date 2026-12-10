"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";

import { accountInfo, accountPost } from "@/lib/store/account-client";

/** Saves a product to the signed-in customer's wishlist. Shows a sign-in link to everyone else. */
export function WishlistButton({ code }: { code: string }) {
  const [state, setState] = useState<"loading" | "guest" | "off" | "on">("loading");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let live = true;
    void accountInfo().then((info) => {
      if (live) setState(!info.account ? "guest" : (info.wishlist ?? []).includes(code) ? "on" : "off");
    });
    return () => { live = false; };
  }, [code]);

  if (state === "loading") return null;
  if (state === "guest") {
    return (
      <p className="mt-4 flex items-center gap-2 text-sm text-brand-ink/60">
        <Heart aria-hidden className="size-4 shrink-0 text-brand-ink/40" />
        <span><Link href="/account" className="text-link text-brand-ink">Sign in</Link> to save this to a wishlist.</span>
      </p>
    );
  }
  const on = state === "on";
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={pending}
      className="mt-3 -ml-3 inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors outline-none hover:bg-brand-ink/6 focus-visible:ring-3 focus-visible:ring-ring/20 disabled:opacity-60"
      onClick={() => {
        setPending(true);
        void accountPost({ action: "wishlist", code, on: !on }).then((result) => {
          setPending(false);
          if (result.ok) setState(on ? "off" : "on");
        });
      }}
    >
      <Heart aria-hidden className={`size-4 transition-transform ${on ? "scale-110 fill-brand-ink" : ""}`} />
      {on ? "Saved to your wishlist" : "Save to wishlist"}
    </button>
  );
}
