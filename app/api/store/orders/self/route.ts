import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminClient } from "@/lib/server/admin";
import { storeSlug } from "@/lib/server/store-catalog";
import { notReady } from "@/lib/store/content";

const headers = { "Cache-Control": "private, no-store" };

const who = { number: z.string().trim().min(4).max(40), phone: z.string().trim().min(6).max(20) };
const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("payment"), ...who, ref: z.string().trim().min(4).max(60) }),
  z.object({
    action: z.literal("return"),
    ...who,
    reason: z.string().trim().min(3).max(500),
    wants: z.enum(["refund", "exchange"]),
    items: z.array(z.object({ name: z.string().min(1).max(200), qty: z.number().int().min(1).max(99) })).min(1).max(30),
  }),
  z.object({ action: z.literal("history"), ...who }),
  z.object({ action: z.literal("downloads"), ...who }),
  z.object({ action: z.literal("repeats"), ...who }),
  z.object({ action: z.literal("repeat-status"), ...who, id: z.uuid(), status: z.enum(["active", "paused", "ended"]) }),
]);

type Admin = ReturnType<typeof createAdminClient>;

/** The store and phone key of an order, when the number and phone given both match it. Null otherwise. */
async function ownOrder(admin: Admin, number: string, phone: string): Promise<{ storeId: string; phoneKey: string } | null> {
  const key = await admin.rpc("phone_key", { p: phone });
  if (key.error || typeof key.data !== "string" || key.data.length < 10) return null;
  const { data: store } = await admin.from("stores").select("id").eq("slug", await storeSlug()).maybeSingle();
  if (!store) return null;
  const { data: order } = await admin.from("orders").select("id").eq("store_id", store.id).eq("phone_key", key.data).ilike("number", number.replace(/[%_\\]/g, "")).limit(1).maybeSingle();
  return order ? { storeId: store.id as string, phoneKey: key.data } : null;
}

/** The database says what went wrong in lower case ("that order was cancelled"). Show it as a sentence. */
function sentence(message: string): string {
  const text = message.trim();
  return text ? `${text[0].toUpperCase()}${text.slice(1)}${/[.!?]$/.test(text) ? "" : "."}` : "That did not work.";
}

/**
 * POST /api/store/orders/self
 * Things a customer does to their own order. Every action needs the order number and the phone on the order, checked in the database.
 */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON." }, { status: 400, headers });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Check what you entered and try again." }, { status: 400, headers });
  const input = parsed.data;
  const admin = createAdminClient();
  const base = { p_number: input.number, p_phone: input.phone };

  if (input.action === "repeats" || input.action === "repeat-status") {
    // Repeat orders for the phone on this order. Quietly empty before the sixth database update.
    const own = await ownOrder(admin, input.number, input.phone);
    if (!own) return NextResponse.json(input.action === "repeats" ? { repeats: [] } : { error: "That did not work. Try again." }, { status: input.action === "repeats" ? 200 : 400, headers });
    if (input.action === "repeat-status") {
      const { data, error } = await admin.from("repeat_orders").update({ status: input.status, last_error: null }).eq("id", input.id).eq("store_id", own.storeId).eq("phone_key", own.phoneKey).neq("status", "ended").select("id");
      if (error || (data ?? []).length === 0) return NextResponse.json({ error: "That did not work. Try again." }, { status: 400, headers });
      return NextResponse.json({ ok: true }, { headers });
    }
    const { data, error } = await admin.from("repeat_orders").select("id, items, every_days, next_on, status").eq("store_id", own.storeId).eq("phone_key", own.phoneKey).neq("status", "ended").order("created_at", { ascending: false }).limit(20);
    return NextResponse.json({ repeats: error ? [] : (data ?? []) }, { headers });
  }

  if (input.action === "downloads") {
    // Files of a paid order. The links work for one hour; asking again gives new ones.
    const { data, error } = await admin.rpc("store_order_downloads", { ...base, p_store: await storeSlug() });
    if (error) return NextResponse.json({ files: [] }, { headers });
    const files: { name: string; url: string }[] = [];
    for (const row of (data ?? []) as { name: string; file_name: string; path: string }[]) {
      const signed = await admin.storage.from("digital-files").createSignedUrl(row.path, 3600, { download: row.file_name });
      if (signed.data?.signedUrl) files.push({ name: row.name, url: signed.data.signedUrl });
    }
    return NextResponse.json({ files }, { headers });
  }

  const result =
    input.action === "payment"
      ? await admin.rpc("submit_payment_ref", { ...base, p_ref: input.ref })
      : input.action === "return"
        ? await admin.rpc("request_store_return", { ...base, p_reason: input.reason, p_items: input.items, p_wants: input.wants })
        : await admin.rpc("lookup_customer_orders", base);

  if (result.error) {
    if (notReady(result.error)) return NextResponse.json({ error: "This is not available yet." }, { status: 400, headers });
    // P0001 is a message written for the customer. Anything else stays private.
    return NextResponse.json({ error: result.error.code === "P0001" ? sentence(result.error.message) : "That did not work. Try again." }, { status: 400, headers });
  }
  return NextResponse.json(input.action === "history" ? { orders: result.data ?? [] } : { ok: true }, { headers });
}
