import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminClient } from "@/lib/server/admin";
import { findOrder } from "@/lib/server/own-order";
import { TOO_MANY, proofRate } from "@/lib/server/rate-limit";
import { storeSlug } from "@/lib/server/store-catalog";
import { sentence } from "@/lib/store/checks";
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

/** A repeat order the store has not confirmed yet: its first order has not reached the customer, and no repeat has been placed. */
function waiting(row: { placed_count?: number | null; last_order?: unknown }): boolean {
  const first = (Array.isArray(row.last_order) ? row.last_order[0] : row.last_order) as { status?: string; paid?: boolean } | null | undefined;
  return !row.placed_count && Boolean(first) && !first?.paid && first?.status !== "delivered" && first?.status !== "returned";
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
  // Only wrong number and phone pairs add up, so a customer looking at their own order is not slowed down.
  const rate = await proofRate(request, input.phone);
  if (!rate.allowed) return NextResponse.json({ error: TOO_MANY }, { status: 429, headers });
  const admin = createAdminClient();
  const found = await findOrder(input.number, input.phone);
  if (found) await rate.matched();
  // The database functions compare the digits as typed, so give them the phone as the order has it: +92 and 0 are the same phone.
  const base = { p_number: found?.number ?? input.number, p_phone: found?.phone ?? input.phone };

  if (input.action === "repeats" || input.action === "repeat-status") {
    // Repeat orders for the phone on this order. Quietly empty before the sixth database update.
    if (!found) return NextResponse.json(input.action === "repeats" ? { repeats: [] } : { error: "That did not work. Try again." }, { status: input.action === "repeats" ? 200 : 400, headers });
    const mine = () => admin.from("repeat_orders").select("id, items, every_days, next_on, status, placed_count, last_order:orders(status, paid)").eq("store_id", found.storeId).eq("phone_key", found.phoneKey);
    if (input.action === "repeat-status") {
      if (input.status === "active") {
        const { data: row } = await mine().eq("id", input.id).maybeSingle();
        if (row && waiting(row)) return NextResponse.json({ error: "We confirm a new repeat order with you before it starts. We will be in touch." }, { status: 400, headers });
      }
      const { data, error } = await admin.from("repeat_orders").update({ status: input.status, last_error: null }).eq("id", input.id).eq("store_id", found.storeId).eq("phone_key", found.phoneKey).neq("status", "ended").select("id");
      if (error || (data ?? []).length === 0) return NextResponse.json({ error: "That did not work. Try again." }, { status: 400, headers });
      return NextResponse.json({ ok: true }, { headers });
    }
    const { data, error } = await mine().neq("status", "ended").order("created_at", { ascending: false }).limit(20);
    const repeats = (error ? [] : (data ?? [])).map((row) => ({ id: row.id, items: row.items, every_days: row.every_days, next_on: row.next_on, status: row.status, waiting: row.status === "paused" && waiting(row) }));
    return NextResponse.json({ repeats }, { headers });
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

  if (!result.error && !found) await rate.matched();
  if (result.error) {
    if (notReady(result.error)) return NextResponse.json({ error: "This is not available yet." }, { status: 400, headers });
    // P0001 is a message written for the customer. Anything else stays private.
    return NextResponse.json({ error: result.error.code === "P0001" ? sentence(result.error.message) : "That did not work. Try again." }, { status: 400, headers });
  }
  return NextResponse.json(input.action === "history" ? { orders: result.data ?? [] } : { ok: true }, { headers });
}
