import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminClient } from "@/lib/server/admin";
import { HOUR, TOO_MANY, clientAddress, giveBackRate, takeRate } from "@/lib/server/rate-limit";
import { storeSlug } from "@/lib/server/store-catalog";
import { notReady } from "@/lib/store/content";

const bodySchema = z.object({
  items: z.array(z.object({ code: z.string().min(1).max(40), qty: z.number().int().min(1).max(99) })).min(1).max(30),
  code: z.string().trim().max(40).optional().default(""),
  city: z.string().trim().max(60).optional().default(""),
  phone: z.string().trim().max(20).optional().default(""),
});

const headers = { "Cache-Control": "private, no-store" };

/** POST /api/store/quote: prices a cart with discount, delivery and tax. Changes nothing. */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON." }, { status: 400, headers });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400, headers });

  // Guessing discount codes is limited. Past the limit the cart is still priced, only without the code.
  const address = parsed.data.code ? clientAddress(request) : null;
  const allowed = await takeRate("code-ip", address, 30, HOUR);
  const { data, error } = await createAdminClient().rpc("quote_store_order", {
    p_items: parsed.data.items,
    p_store: await storeSlug(),
    p_code: (allowed && parsed.data.code) || null,
    p_city: parsed.data.city || null,
    p_phone: parsed.data.phone || null,
  });
  // Before the database update the checkout works as it did: product prices only.
  if (error) return NextResponse.json(notReady(error) ? { unavailable: true } : { error: "Could not price the cart." }, { status: notReady(error) ? 200 : 400, headers });
  if (!allowed) return NextResponse.json({ ...(data as object), code_error: TOO_MANY }, { headers });
  // A code that works is not counted: the checkout asks again on every change of city.
  if (!(data as { code_error?: string | null }).code_error) await giveBackRate("code-ip", address);
  return NextResponse.json(data, { headers });
}
