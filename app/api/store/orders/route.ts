import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminClient } from "@/lib/server/admin";
import { storeSlug } from "@/lib/server/store-catalog";
import { notReady } from "@/lib/store/content";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(6).max(20),
  address: z.string().trim().min(4).max(500),
  note: z.string().trim().max(500).optional().default(""),
  method: z.enum(["jazzcash", "easypaisa", "card", "cod"]),
  items: z.array(z.object({ code: z.string().min(1).max(40), qty: z.number().int().min(1).max(99) })).min(1).max(30),
  code: z.string().trim().max(40).optional().default(""),
  city: z.string().trim().max(60).optional().default(""),
  checkout: z.uuid().optional(),
});

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const admin = createAdminClient();
  const base = {
    p_name: parsed.data.name,
    p_phone: parsed.data.phone,
    p_address: parsed.data.address,
    p_note: parsed.data.note,
    p_method: parsed.data.method,
    p_items: parsed.data.items,
    p_store: storeSlug(),
  };
  let { data, error } = await admin.rpc("place_store_order", {
    ...base,
    p_code: parsed.data.code || null,
    p_city: parsed.data.city || null,
    p_checkout: parsed.data.checkout ?? null,
  });
  // Before the database update the function takes the old arguments. A discount code cannot be honoured then, so refuse instead of charging full price silently.
  if (error && notReady(error)) {
    if (parsed.data.code) return NextResponse.json({ error: "Discount codes are not available yet. Remove the code to order." }, { status: 400 });
    ({ data, error } = await admin.rpc("place_store_order", base));
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data);
}
