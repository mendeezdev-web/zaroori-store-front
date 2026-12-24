import "server-only";

import { createAdminClient } from "@/lib/server/admin";
import { currentStoreId } from "@/lib/server/store-catalog";
import { phoneKey, pkMobile } from "@/lib/store/checks";

export type OwnOrder = { id: string; storeId: string; number: string; phone: string; phoneKey: string; status: string; paid: boolean; accountId: string | null };

/**
 * This store's order with exactly this number, when the phone given is the one on it, however either phone was typed.
 * The number is matched exactly, never as a pattern, so "*" or "%" find nothing.
 * Null when the two do not match. Undefined when it could not be checked.
 */
export async function findOrder(number: string, phone: string): Promise<OwnOrder | null | undefined> {
  const storeId = await currentStoreId();
  if (!storeId) return undefined;
  const { data, error } = await createAdminClient().from("orders").select("id, number, phone, status, paid, customer_account_id").eq("store_id", storeId).eq("number", number.trim().toUpperCase()).maybeSingle();
  if (error) return undefined;
  const same = (value: string) => phoneKey(pkMobile(value) ?? value);
  if (!data || same(phone).length < 6 || same(String(data.phone)) !== same(phone)) return null;
  return { id: data.id as string, storeId, number: data.number as string, phone: data.phone as string, phoneKey: phoneKey(String(data.phone)), status: data.status as string, paid: Boolean(data.paid), accountId: (data.customer_account_id as string | null) ?? null };
}
