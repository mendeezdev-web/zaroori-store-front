import { NextResponse, after } from "next/server";
import { z } from "zod";

import { currentAccount } from "@/lib/server/account";
import { createAdminClient } from "@/lib/server/admin";
import { afterOrderChange } from "@/lib/server/order-notify";
import { DAY, HOUR, clientAddress, giveBackRate, takeRate } from "@/lib/server/rate-limit";
import { currentStoreId, getStoreProduct, storeSlug } from "@/lib/server/store-catalog";
import { storeDetails } from "@/lib/server/store-content";
import { storeExtras } from "@/lib/server/store-extras";
import { MAX_PIECES, NAME_HELP, PHONE_HELP, TOO_BIG, badName, basketKey, phoneKey, pkMobile, sentence, waNumber } from "@/lib/store/checks";
import { notReady } from "@/lib/store/content";

/** Orders from one phone that may be waiting to be packed, placed within a day. */
const OPEN_PER_PHONE = 5;

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(6).max(20),
  address: z.string().trim().min(4).max(500),
  note: z.string().trim().max(500).optional().default(""),
  // Cash on delivery is the only way to pay.
  method: z.enum(["cod"]),
  items: z.array(z.object({ code: z.string().min(1).max(40), qty: z.number().int().min(1).max(99) })).min(1).max(30),
  code: z.string().trim().max(40).optional().default(""),
  city: z.string().trim().max(60).optional().default(""),
  checkout: z.uuid().optional(),
  email: z.string().trim().max(120).optional().default(""),
  gift: z.string().trim().max(40).optional().default(""),
  referrer: z.string().trim().max(120).optional().default(""),
  utm: z.string().trim().max(60).optional().default(""),
  // 0 means once. Repeats are cash on delivery only, because nothing can be charged by itself.
  repeat: z.union([z.literal(0), z.literal(7), z.literal(14), z.literal(30)]).optional().default(0),
});

type Body = z.infer<typeof bodySchema>;
type Admin = ReturnType<typeof createAdminClient>;

const refuse = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** What every placed order answers with, besides the order itself. */
async function answer(method: Body["method"], placed: Record<string, unknown>) {
  const [{ instructions }, details] = await Promise.all([storeExtras(), storeDetails()]);
  return NextResponse.json({ ...placed, instructions: instructions[method] ?? null, whatsapp: waNumber(details.contactPhone) });
}

/**
 * The order this checkout already made, when the same phone sends the same basket again: the answer was lost
 * on a weak connection, or the order waited on the phone to be sent. Null when there is none.
 */
async function alreadyPlaced(admin: Admin, checkout: string, phone: string, items: Body["items"]) {
  const prior = await admin.from("checkouts").select("order_id").eq("id", checkout).maybeSingle();
  if (!prior.data?.order_id) return null;
  const { data } = await admin
    .from("orders")
    .select("id, number, total, status, phone, gift_card_total, order_items(qty, sku:skus(code))")
    .eq("id", prior.data.order_id)
    .maybeSingle();
  if (!data || data.status === "cancelled" || phoneKey(String(data.phone)) !== phone) return null;
  const lines = (data.order_items ?? []) as unknown as { qty: number; sku: { code: string } | { code: string }[] | null }[];
  const same = basketKey(lines.map((line) => ({ code: (Array.isArray(line.sku) ? line.sku[0] : line.sku)?.code ?? "", qty: line.qty }))) === basketKey(items);
  if (!same) return null;
  const gift = Number(data.gift_card_total ?? 0);
  return { id: data.id as string, number: data.number as string, total: Number(data.total), due: Number(data.total) - gift, gift_applied: gift };
}

/** The database answers "not available: ZR-001". Say which product and what is left, in words. */
async function unavailable(message: string): Promise<string | null> {
  const code = /^not available: (.+)$/.exec(message.trim())?.[1];
  if (!code) return null;
  const product = await getStoreProduct(code).catch(() => null);
  if (!product) return "Something in your cart is no longer sold. Remove it to order.";
  return product.stock_qty > 0 ? `${product.name}: only ${product.stock_qty} left. Lower the number to order.` : `${product.name} is sold out. Remove it to order.`;
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return refuse("Send JSON.");
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return refuse(parsed.error.issues[0].message);

  const phone = pkMobile(parsed.data.phone);
  if (!phone) return refuse(PHONE_HELP);
  if (badName(parsed.data.name)) return refuse(NAME_HELP);
  if (parsed.data.items.reduce((n, item) => n + item.qty, 0) > MAX_PIECES) return refuse(TOO_BIG);

  const admin = createAdminClient();
  const { checkout, items, method } = parsed.data;
  if (checkout) {
    const earlier = await alreadyPlaced(admin, checkout, phone, items);
    if (earlier) return answer(method, { ...earlier, repeat_days: parsed.data.repeat || null });
  }

  // Limits against prank and scripted orders: every order takes stock at once. Failed tries are handed back.
  // Many phones share one address on mobile data, so the allowance is not tight.
  const address = clientAddress(request);
  const hourly = await takeRate("order-ip", address, 10, HOUR);
  if (!hourly || !(await takeRate("order-ip-day", address, 30, DAY))) {
    return refuse("Too many orders from this connection. Try again later, or contact us.", 429);
  }
  let placedOrder = false;
  try {
    // Two copies of one order arriving together: only the first may go on.
    if (checkout && !(await takeRate("order-once", checkout, 1, 90))) return refuse("This order is already being placed. Wait a moment.", 503);
    try {
      // A wrong discount code here counts the same as at the price check, so orders cannot be used to guess codes.
      if (parsed.data.code && !(await takeRate("code-ip", address, 30, HOUR))) return refuse("Too many tries with discount codes. Remove the code to order.", 429);

      const storeId = await currentStoreId();
      if (storeId) {
        const since = new Date(Date.now() - DAY * 1000).toISOString();
        const open = await admin.from("orders").select("id", { count: "exact", head: true }).eq("store_id", storeId).eq("phone_key", phone).eq("status", "placed").gte("created_at", since);
        if ((open.count ?? 0) >= OPEN_PER_PHONE) return refuse("You already have several orders waiting. Contact us to change or add to them.", 409);
      }

      const slug = await storeSlug();
      // The checkout row is where the order is noted, which is how a second copy is recognised above.
      if (checkout) await admin.rpc("save_checkout", { p_id: checkout, p_store: slug, p_name: parsed.data.name, p_phone: phone, p_address: parsed.data.address, p_items: items });

      const repeating = parsed.data.repeat > 0 && method === "cod";
      const flag = "[Asked for a repeat order: confirm by phone, then press Resume under Repeat orders]";
      const base = {
        p_name: parsed.data.name,
        p_phone: phone,
        p_address: parsed.data.address,
        p_note: repeating ? `${flag} ${parsed.data.note}`.trim().slice(0, 500) : parsed.data.note,
        p_method: method,
        p_items: items,
        p_store: slug,
      };
      let { data, error } = await admin.rpc("place_store_order", {
        ...base,
        p_code: parsed.data.code || null,
        p_city: parsed.data.city || null,
        p_checkout: checkout ?? null,
      });
      // Before the database update the function takes the old arguments. A discount code cannot be honoured then, so refuse instead of charging full price silently.
      if (error && notReady(error)) {
        if (parsed.data.code) return refuse("Discount codes are not available yet. Remove the code to order.");
        ({ data, error } = await admin.rpc("place_store_order", base));
      }
      if (error) {
        const stock = await unavailable(error.message);
        if (stock) return refuse(stock, 409);
        // P0001 is a message written for the customer. Anything else stays private.
        return error.code === "P0001" ? refuse(sentence(error.message)) : refuse("Could not place the order. Try again.", 500);
      }
      placedOrder = true;
      if (parsed.data.code) await giveBackRate("code-ip", address);

      const placed = data as { id?: string; number?: string; total?: number };
      let extra: { gift_applied?: number; gift_error?: string | null; due?: number; repeat_days?: number } = {};
      if (placed.id) {
        // At most three order emails a day to one address, so the form cannot be used to flood someone's inbox.
        const email = parsed.data.email && (await takeRate("order-email", parsed.data.email.toLowerCase(), 3, DAY)) ? parsed.data.email : "";
        // Email, gift card and where the visitor came from are saved in a second step that arrives with the second database update.
        const finished = await admin.rpc("finish_store_order", {
          p_order: placed.id,
          p_email: email || null,
          p_gift: parsed.data.gift || null,
          p_referrer: parsed.data.referrer || null,
          p_utm: parsed.data.utm || null,
        });
        if (!finished.error && finished.data) extra = finished.data as typeof extra;
        else if (parsed.data.gift) extra = { gift_error: "The gift card could not be used. The order is placed for the full amount; contact us and we will sort it out." };
        const id = placed.id;
        if (repeating && storeId) {
          // Repeat orders arrive with the fifth database update. Without it the order is still placed, once.
          // Saved paused: nothing repeats until the store has confirmed it with the customer and resumed it.
          const nextOn = new Date(Date.now() + 5 * 3_600_000 + parsed.data.repeat * 86_400_000).toISOString().slice(0, 10);
          const saved = await admin.from("repeat_orders").insert({
            store_id: storeId,
            customer_name: parsed.data.name,
            phone,
            address: parsed.data.address.slice(0, 400),
            city: parsed.data.city || null,
            items,
            every_days: parsed.data.repeat,
            next_on: nextOn,
            status: "paused",
            last_order_id: id,
          });
          if (!saved.error) extra.repeat_days = parsed.data.repeat;
        }
        // An order placed while signed in goes into that customer's account.
        const account = await currentAccount();
        if (account) await admin.from("orders").update({ customer_account_id: account.id }).eq("id", id);
        // Webhooks and the "order received" email go out after the customer has their answer.
        after(() => afterOrderChange(id, "order.created", "order_placed"));
      }
      return answer(method, { ...placed, ...extra });
    } finally {
      if (checkout) await giveBackRate("order-once", checkout, 100);
    }
  } finally {
    if (!placedOrder) {
      await giveBackRate("order-ip", address);
      await giveBackRate("order-ip-day", address);
    }
  }
}
