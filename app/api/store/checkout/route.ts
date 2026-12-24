import { z } from "zod";

import { createAdminClient } from "@/lib/server/admin";
import { HOUR, clientAddress, takeRate } from "@/lib/server/rate-limit";
import { storeSlug } from "@/lib/server/store-catalog";
import { badName, pkMobile } from "@/lib/store/checks";

const bodySchema = z.object({
  id: z.uuid(),
  name: z.string().trim().max(120).optional().default(""),
  phone: z.string().trim().min(6).max(20),
  address: z.string().trim().max(500).optional().default(""),
  email: z.string().trim().max(120).optional().default(""),
  items: z.array(z.object({ code: z.string().min(1).max(40), qty: z.number().int().min(1).max(99) })).min(1).max(30),
});

/**
 * POST /api/store/checkout
 * Keeps a checkout the customer has started, so the team can follow up if it is not finished.
 * Always answers 204: saving this must never get in the way of placing the order.
 */
export async function POST(request: Request) {
  try {
    const parsed = bodySchema.safeParse(await request.json());
    // Only a real mobile number is worth following up, and one connection cannot fill the list with made-up ones.
    const phone = parsed.success ? pkMobile(parsed.data.phone) : null;
    if (parsed.success && phone && (await takeRate("checkout-ip", clientAddress(request), 60, HOUR))) {
      const admin = createAdminClient();
      await admin.rpc("save_checkout", {
        p_id: parsed.data.id,
        p_store: await storeSlug(),
        // A "name" carrying a link is not kept: the reminder email greets people by it.
        p_name: badName(parsed.data.name) ? "" : parsed.data.name,
        p_phone: phone,
        p_address: parsed.data.address,
        p_items: parsed.data.items,
      });
      // The email is kept so an unfinished checkout can get one reminder. The column arrives with the third database update; before it this quietly does nothing.
      const email = parsed.data.email.toLowerCase();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        // One address is reminded about one checkout a week, however many carry it.
        const since = new Date(Date.now() - 7 * 24 * HOUR * 1000).toISOString();
        const other = await admin.from("checkouts").select("id").eq("email", email).neq("id", parsed.data.id).gte("updated_at", since).limit(1);
        if (!other.error && other.data.length === 0) await admin.from("checkouts").update({ email }).eq("id", parsed.data.id).is("order_id", null);
      }
    }
  } catch {
    // Not saved. The customer can still order.
  }
  return new Response(null, { status: 204 });
}
