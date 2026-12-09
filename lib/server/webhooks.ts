import "server-only";

import { createHmac } from "node:crypto";

import { createAdminClient } from "@/lib/server/admin";

export const WEBHOOK_EVENTS = ["order.created", "order.updated", "order.refunded"] as const;
export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

/** How long to wait before each further try: 5 minutes, 30 minutes, 2 hours, 12 hours. After that the call is given up. */
export const RETRY_AFTER_MS = [5 * 60_000, 30 * 60_000, 2 * 3_600_000, 12 * 3_600_000];

export function signWebhook(secret: string, body: string): string {
  return createHmac("sha256", secret).update(body).digest("hex");
}

/**
 * Tells the store's webhooks that something happened. Never throws and never blocks the action for long:
 * each call gets five seconds. The body is signed: X-Zaroori-Signature is the HMAC-SHA256 of the body with the webhook's secret, in hex.
 */
export async function sendWebhooks(storeId: string, event: WebhookEvent, data: Record<string, unknown>): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: hooks, error } = await admin.from("webhooks").select("id, url, secret, events").eq("store_id", storeId).eq("active", true);
    if (error || !hooks || hooks.length === 0) return;
    const body = JSON.stringify({ event, sent_at: new Date().toISOString(), data });
    await Promise.all(
      hooks
        .filter((hook) => (hook.events as string[]).includes(event))
        .map(async (hook) => {
          let status: number | null = null;
          try {
            const res = await fetch(hook.url as string, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Zaroori-Event": event,
                "X-Zaroori-Signature": signWebhook(hook.secret as string, body),
              },
              body,
              redirect: "manual",
              signal: AbortSignal.timeout(5000),
            });
            status = res.status;
          } catch {
            status = null;
          }
          const ok = status != null && status >= 200 && status < 300;
          const row = { webhook_id: hook.id, event, status_code: status, ok };
          // A failed call is kept with its body so the scheduled job can send it again. Before the third database update there is nowhere to keep it.
          const kept = ok ? { error: null } : await admin.from("webhook_deliveries").insert({ ...row, payload: body, next_attempt_at: new Date(Date.now() + RETRY_AFTER_MS[0]).toISOString() });
          if (ok || kept.error) await admin.from("webhook_deliveries").insert(row);
        }),
    );
  } catch {
    // A webhook problem must not undo or fail the thing that triggered it.
  }
}
