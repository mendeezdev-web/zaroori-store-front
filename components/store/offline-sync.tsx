"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { flushPending, readPending } from "@/lib/store/offline-orders";

/** Registers the service worker and sends any orders placed offline as soon as the connection is back. */
export function OfflineSync() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const sync = async () => {
      if (readPending().length === 0) return;
      const { sent, refused } = await flushPending();
      if (sent.length) toast.success(sent.length === 1 ? `Your offline order was sent: ${sent[0]}` : `${sent.length} offline orders were sent: ${sent.join(", ")}`);
      if (refused) toast.error("An order made offline could not be placed. Please order again.");
    };
    void sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, []);
  return null;
}
