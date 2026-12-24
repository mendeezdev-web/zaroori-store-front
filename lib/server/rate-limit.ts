import "server-only";

import { createHmac } from "node:crypto";

import { createAdminClient } from "@/lib/server/admin";
import { storeSlug } from "@/lib/server/store-catalog";
import { phoneKey } from "@/lib/store/checks";
import { notReady } from "@/lib/store/content";

export const HOUR = 3600;
export const DAY = 24 * HOUR;
export const TOO_MANY = "Too many tries. Wait an hour, or contact us.";

// Used until supabase/migrations/20261231004600_store_fixes.sql is run. It counts per server, so it is weaker.
const local = new Map<string, { hits: number; until: number }>();

function takeLocal(key: string, max: number, seconds: number): boolean {
  const now = Date.now();
  const row = local.get(key);
  if (!row || row.until <= now) {
    if (local.size >= 5000) local.clear();
    local.set(key, { hits: 1, until: now + seconds * 1000 });
    return true;
  }
  if (row.hits >= max) return false;
  row.hits += 1;
  return true;
}

/** The visitor's internet address, as the host reports it. Null on a host that does not. */
export function clientAddress(request: Request): string | null {
  return request.headers.get("x-real-ip")?.trim() || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
}

/** A keyed hash, so the counter never holds the phone number or address itself. */
async function rateKey(name: string, subject: string): Promise<string> {
  const hash = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "store").update(`${await storeSlug()}|${subject}`).digest("hex");
  return `${name}:${hash.slice(0, 32)}`;
}

/**
 * Counts one use. False when the subject has used up its allowance. An unknown subject is not limited,
 * and neither is anyone when the counter itself is failing: a broken counter must not stop orders.
 */
export async function takeRate(name: string, subject: string | null, max: number, seconds: number): Promise<boolean> {
  if (!subject) return true;
  const key = await rateKey(name, subject);
  const { data, error } = await createAdminClient().rpc("take_store_rate", { p_key: key, p_max: max, p_window_seconds: seconds });
  if (!error) return data !== false;
  return notReady(error) ? takeLocal(key, max, seconds) : true;
}

export async function giveBackRate(name: string, subject: string | null, hits = 1): Promise<void> {
  if (!subject) return;
  const key = await rateKey(name, subject);
  const { error } = await createAdminClient().rpc("give_back_store_rate", { p_key: key, p_hits: hits });
  if (error && notReady(error)) {
    const row = local.get(key);
    if (row) row.hits = Math.max(0, row.hits - hits);
  }
}

/**
 * For forms where an order number and a phone prove who is asking. Only wrong guesses should add up,
 * so call `matched()` once the pair turned out to be right.
 */
export async function proofRate(request: Request, phone: string): Promise<{ allowed: boolean; matched: () => Promise<void> }> {
  const address = clientAddress(request);
  const key = phoneKey(phone);
  const allowed = (await takeRate("proof-ip", address, 40, HOUR)) && (await takeRate("proof-phone", key, 20, HOUR));
  return {
    allowed,
    matched: async () => {
      await giveBackRate("proof-ip", address);
      await giveBackRate("proof-phone", key);
    },
  };
}
