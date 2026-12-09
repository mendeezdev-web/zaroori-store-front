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
      <p className="mt-4 text-sm text-brand-ink/60">
        <Link href="/account" className="underline decoration-brand-yellow decoration-2 underline-offset-4">Sign in</Link> to save this to a wishlist.
      </p>
    );
  }
  const on = state === "on";
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={pending}
      className="mt-4 inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline disabled:opacity-60"
      onClick={() => {
        setPending(true);
        void accountPost({ action: "wishlist", code, on: !on }).then((result) => {
          setPending(false);
          if (result.ok) setState(on ? "off" : "on");
        });
      }}
    >
      <Heart aria-hidden className={`size-4 ${on ? "fill-brand-ink" : ""}`} />
      {on ? "Saved to your wishlist" : "Save to wishlist"}
    </button>
  );
}
