import "server-only";

import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import { cookies } from "next/headers";

import { createAdminClient } from "@/lib/server/admin";
import { currentStoreId } from "@/lib/server/store-catalog";

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export const ACCOUNT_COOKIE = "zr_account";
const SESSION_DAYS = 30;

export type Account = { id: string; storeId: string; name: string; phone: string; email: string | null };

/** The same phone, however it was typed. Keep in step with public.phone_key in the database. */
export function phoneKey(phone: string): string {
  const d = phone.replace(/[^0-9]/g, "");
  if (d.startsWith("0092") && d.length >= 12) return `0${d.slice(4)}`;
  if (d.startsWith("92") && d.length === 12) return `0${d.slice(2)}`;
  if (d.startsWith("3") && d.length === 10) return `0${d}`;
  return d;
}

/** A salted scrypt hash. The password itself is never stored or logged. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const wanted = Buffer.from(hash, "base64");
  const got = await scryptAsync(password, Buffer.from(salt, "base64"), wanted.length);
  return got.length === wanted.length && timingSafeEqual(got, wanted);
}

export function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function newToken(): string {
  return randomBytes(32).toString("hex");
}

/** Signs the browser in. Only a hash of the token is kept in the database. */
export async function startSession(accountId: string): Promise<void> {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 3_600_000);
  const admin = createAdminClient();
  const { error } = await admin.from("customer_sessions").insert({ token_hash: tokenHash(token), account_id: accountId, expires_at: expires.toISOString() });
  if (error) throw new Error("Could not sign in.");
  void admin.from("customer_sessions").delete().lt("expires_at", new Date().toISOString()).then(() => undefined);
  (await cookies()).set(ACCOUNT_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(ACCOUNT_COOKIE)?.value;
  if (token) await createAdminClient().from("customer_sessions").delete().eq("token_hash", tokenHash(token));
  jar.delete(ACCOUNT_COOKIE);
}

/** The signed-in customer of this store, or null. Null too before the third database update is run. */
export async function currentAccount(): Promise<Account | null> {
  try {
    const token = (await cookies()).get(ACCOUNT_COOKIE)?.value;
    if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
    const storeId = await currentStoreId();
    if (!storeId) return null;
    const { data, error } = await createAdminClient()
      .from("customer_sessions")
      .select("expires_at, account:customer_accounts(id, store_id, name, phone, email)")
      .eq("token_hash", tokenHash(token))
      .maybeSingle();
    if (error || !data || new Date(data.expires_at as string).getTime() <= Date.now()) return null;
    const account = (Array.isArray(data.account) ? data.account[0] : data.account) as { id: string; store_id: string; name: string; phone: string; email: string | null } | null;
    if (!account || account.store_id !== storeId) return null;
    return { id: account.id, storeId: account.store_id, name: account.name, phone: account.phone, email: account.email };
  } catch {
    return null;
  }
}
