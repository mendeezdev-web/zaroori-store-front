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

const UTM_KEY = "zaroori-utm";

/** The campaign a visitor arrived from (?utm_source=…), remembered for this tab so the order can be credited to it. */
export function campaign(): string {
  try {
    const fromLink = new URLSearchParams(window.location.search).get("utm_source")?.trim().slice(0, 60) ?? "";
    if (fromLink) sessionStorage.setItem(UTM_KEY, fromLink);
    return fromLink || sessionStorage.getItem(UTM_KEY) || "";
  } catch {
    return "";
  }
}

const REF_KEY = "zaroori-ref";

/** The site a visitor came from, remembered for this tab. Only the site name is kept, never the full address. */
export function arrivedFrom(): string {
  try {
    let host = "";
    if (document.referrer) {
      const url = new URL(document.referrer);
      if (url.hostname !== window.location.hostname) host = url.hostname;
    }
    if (host) sessionStorage.setItem(REF_KEY, host);
    return host || sessionStorage.getItem(REF_KEY) || "";
  } catch {
    return "";
  }
}

/** Counts page views for the store's own analytics. Sends a random id for this tab, the page path and the referring site. */
export function VisitBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    const session = sessionId();
    if (!session) return;
    arrivedFrom();
    void fetch("/api/store/visit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ session, path: pathname, referrer: document.referrer, utm: campaign() }),
      keepalive: true,
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
