import { z } from "zod";

import { createAdminClient } from "@/lib/server/admin";
import { storeSlug } from "@/lib/server/store-catalog";

const bodySchema = z.object({
  id: z.uuid(),
  name: z.string().trim().max(120).optional().default(""),
  phone: z.string().trim().min(6).max(20),
  address: z.string().trim().max(500).optional().default(""),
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
    if (parsed.success) {
      await createAdminClient().rpc("save_checkout", {
        p_id: parsed.data.id,
        p_store: storeSlug(),
        p_name: parsed.data.name,
        p_phone: parsed.data.phone,
        p_address: parsed.data.address,
        p_items: parsed.data.items,
      });
    }
  } catch {
    // Not saved. The customer can still order.
  }
  return new Response(null, { status: 204 });
}
