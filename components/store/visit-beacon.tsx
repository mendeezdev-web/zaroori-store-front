"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const KEY = "zaroori-visit";

function sessionId(): string | null {
  try {
    let id = sessionStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID().replace(/-/g, "");
      sessionStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

/** Counts page views for the store's own analytics. Sends a random id for this tab, the page path and the referring site. */
export function VisitBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    const session = sessionId();
    if (!session) return;
    void fetch("/api/store/visit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ session, path: pathname, referrer: document.referrer }),
      keepalive: true,
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
