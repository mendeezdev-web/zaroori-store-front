import { NextResponse, after } from "next/server";
import { z } from "zod";

import { currentAccount } from "@/lib/server/account";
import { createAdminClient } from "@/lib/server/admin";
import { afterOrderChange } from "@/lib/server/order-notify";
import { storeSlug } from "@/lib/server/store-catalog";
import { storeExtras } from "@/lib/server/store-extras";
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
  email: z.string().trim().max(120).optional().default(""),
  gift: z.string().trim().max(40).optional().default(""),
  referrer: z.string().trim().max(120).optional().default(""),
  utm: z.string().trim().max(60).optional().default(""),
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

  const placed = data as { id?: string; number?: string; total?: number };
  let extra: { gift_applied?: number; gift_error?: string | null; due?: number } = {};
  if (placed.id) {
    // Email, gift card and where the visitor came from are saved in a second step that arrives with the second database update.
    const finished = await admin.rpc("finish_store_order", {
      p_order: placed.id,
      p_email: parsed.data.email || null,
      p_gift: parsed.data.gift || null,
      p_referrer: parsed.data.referrer || null,
      p_utm: parsed.data.utm || null,
    });
    if (!finished.error && finished.data) extra = finished.data as typeof extra;
    else if (parsed.data.gift) extra = { gift_error: "The gift card could not be used. The order is placed for the full amount; contact us and we will sort it out." };
    const id = placed.id;
    // An order placed while signed in goes into that customer's account.
    const account = await currentAccount();
    if (account) await admin.from("orders").update({ customer_account_id: account.id }).eq("id", id);
    // Webhooks and the "order received" email go out after the customer has their answer.
    after(() => afterOrderChange(id, "order.created", "order_placed"));
  }
  const { instructions } = await storeExtras();
  return NextResponse.json({ ...placed, ...extra, instructions: instructions[parsed.data.method] ?? null });
}
