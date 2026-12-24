import "server-only";

import { rupees as rs } from "@/lib/store/money";
import { NOTIFY_LABEL, fillTemplate, readNotifications, type NotifyKind } from "@/lib/store/extras";
import { createAdminClient } from "@/lib/server/admin";
import { emailReady, sendEmail } from "@/lib/server/email";
import { sendWebhooks, type WebhookEvent } from "@/lib/server/webhooks";

/** Anyone can type anything at checkout and these emails leave from the store's address, so only two words of letters are kept. */
function greetingName(name: string | null | undefined): string {
  const words = String(name ?? "")
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{M}'’-]/gu, "").slice(0, 20))
    .filter((word) => /\p{L}/u.test(word));
  return words.slice(0, 2).join(" ") || "there";
}

/**
 * Runs after an order changed: tells the store's webhooks, and emails the customer when the store has
 * switched that message on. Never throws; a failure here must not undo the change that was just saved.
 */
export async function afterOrderChange(id: string, event: WebhookEvent, emailKind?: NotifyKind): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: order, error } = await admin
      .from("orders")
      .select("id, store_id, number, status, paid, customer_name, phone, email, address, city, subtotal, discount_total, discount_code, shipping_fee, tax_total, total, gift_card_total, refunded_total, payment_method, payment_ref, courier, tracking_number, source, created_at, store:stores(id, name, website_url, notifications, payment_instructions)")
      .eq("id", id)
      .maybeSingle();
    if (error || !order) return;
    const store = (Array.isArray(order.store) ? order.store[0] : order.store) as
      | { id: string; name: string; website_url: string | null; notifications: unknown; payment_instructions: Record<string, string> | null }
      | null;
    if (!store) return;
    const { store: _store, ...plain } = order;
    void _store;

    const jobs: Promise<unknown>[] = [sendWebhooks(store.id, event, { order: plain })];
    if (emailKind && order.email && emailReady()) {
      const template = readNotifications(store.notifications)[emailKind];
      if (template.email) {
        const text = fillTemplate(template.text, {
          name: greetingName(order.customer_name as string),
          number: order.number as string,
          store: store.name,
          total: rs(Number(order.total)),
          due: rs(Math.max(Number(order.total) - Number(order.gift_card_total ?? 0), 0)),
          courier: (order.courier as string | null) ?? "our courier",
          tracking: (order.tracking_number as string | null) ?? "",
          instructions: store.payment_instructions?.[order.payment_method as string] ?? "",
          link: store.website_url ? `${store.website_url.replace(/\/$/, "")}/order?number=${encodeURIComponent(order.number as string)}` : "",
        });
        jobs.push(
          sendEmail({ to: order.email as string, subject: `${NOTIFY_LABEL[emailKind]}: ${order.number} · ${store.name}`, text }).then((sent) =>
            admin.from("message_log").insert({
              store_id: store.id, order_id: id, channel: "email", recipient: order.email, kind: emailKind,
              status: sent.ok ? "sent" : "failed", detail: sent.ok ? "Sent automatically" : sent.error.slice(0, 300),
            }),
          ),
        );
      }
    }
    await Promise.all(jobs);
  } catch {
    // Deliberately quiet.
  }
}
