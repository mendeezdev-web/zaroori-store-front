import { NextResponse } from "next/server";
import { z } from "zod";

import { currentAccount, endSession, hashPassword, newToken, phoneKey, startSession, tokenHash, verifyPassword } from "@/lib/server/account";
import { createAdminClient } from "@/lib/server/admin";
import { emailReady, sendEmail } from "@/lib/server/email";
import { currentStoreId, storefront } from "@/lib/server/store-catalog";
import { publicOrigin } from "@/lib/site-url";
import { notReady } from "@/lib/store/content";

const headers = { "Cache-Control": "private, no-store" };
const ok = (body: Record<string, unknown> = {}) => NextResponse.json({ ok: true, ...body }, { headers });
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status, headers });

const phone = z.string().trim().min(6).max(20);
const password = z.string().min(8, "Use a password of 8 characters or more.").max(200);
const email = z.union([z.literal(""), z.email().max(120)]);

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("register"), name: z.string().trim().min(1).max(120), phone, password, email: email.optional().default("") }),
  z.object({ action: z.literal("login"), phone, password: z.string().min(1).max(200) }),
  z.object({ action: z.literal("logout") }),
  z.object({ action: z.literal("profile"), name: z.string().trim().min(1).max(120), email }),
  z.object({ action: z.literal("password"), current: z.string().min(1).max(200), password }),
  z.object({ action: z.literal("reset-request"), phone }),
  z.object({ action: z.literal("reset"), token: z.string().regex(/^[0-9a-f]{64}$/), password }),
  z.object({ action: z.literal("address-add"), label: z.string().trim().min(1).max(30), name: z.string().trim().min(1).max(120), phone, address: z.string().trim().min(4).max(500), city: z.string().trim().max(60).optional().default("") }),
  z.object({ action: z.literal("address-delete"), id: z.uuid() }),
  z.object({ action: z.literal("wishlist"), code: z.string().trim().min(1).max(40), on: z.boolean() }),
  z.object({ action: z.literal("claim"), number: z.string().trim().min(4).max(40), phone }),
]);

const LOCK_AFTER = 5;
const LOCK_MINUTES = 15;

/** GET /api/store/account: who is signed in, with their saved addresses and wishlist. { account: null } when nobody is. */
export async function GET() {
  const account = await currentAccount();
  if (!account) return NextResponse.json({ account: null }, { headers });
  const admin = createAdminClient();
  const [addresses, wishlist] = await Promise.all([
    admin.from("customer_addresses").select("id, label, name, phone, address, city").eq("account_id", account.id).order("created_at"),
    admin.from("wishlist_items").select("sku:skus(code)").eq("account_id", account.id),
  ]);
  return NextResponse.json(
    {
      account: { name: account.name, phone: account.phone, email: account.email },
      addresses: addresses.data ?? [],
      wishlist: (wishlist.data ?? []).flatMap((row) => ((Array.isArray(row.sku) ? row.sku[0] : row.sku) as { code?: string } | null)?.code ?? []),
    },
    { headers },
  );
}

/** POST /api/store/account: everything a customer does to their own account. JSON only, so another site cannot post a form here. */
export async function POST(request: Request) {
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) return fail("Send JSON.");
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return fail("Send JSON.");
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message?.startsWith("Use a password") ? parsed.error.issues[0].message : "Check what you entered and try again.");
  const input = parsed.data;
  const admin = createAdminClient();
  const storeId = await currentStoreId();
  if (!storeId) return fail("Accounts are not available yet.", 503);

  try {
    if (input.action === "register") {
      const key = phoneKey(input.phone);
      if (key.length < 6) return fail("Enter your phone number.");
      const { data, error } = await admin
        .from("customer_accounts")
        .insert({ store_id: storeId, phone_key: key, phone: input.phone, name: input.name, email: input.email ? input.email.toLowerCase() : null, password_hash: await hashPassword(input.password) })
        .select("id")
        .single();
      if (error) {
        if (error.code === "23505") return fail("There is already an account for that phone number. Sign in instead.");
        return fail(notReady(error) ? "Accounts are not available yet." : "Could not make the account. Try again.", notReady(error) ? 503 : 400);
      }
      await startSession(data.id as string);
      return ok();
    }

    if (input.action === "login") {
      const { data: account, error } = await admin.from("customer_accounts").select("id, password_hash, failed_logins, locked_until").eq("store_id", storeId).eq("phone_key", phoneKey(input.phone)).maybeSingle();
      if (error) return fail(notReady(error) ? "Accounts are not available yet." : "Could not sign in. Try again.", notReady(error) ? 503 : 400);
      // The same answer whether the phone is unknown or the password is wrong, so this cannot be used to find out who has an account.
      const wrong = "That phone number and password do not match.";
      if (!account) {
        await hashPassword(input.password);
        return fail(wrong, 401);
      }
      if (account.locked_until && new Date(account.locked_until as string).getTime() > Date.now()) return fail(`Too many wrong tries. Wait ${LOCK_MINUTES} minutes, or reset your password.`, 429);
      if (!(await verifyPassword(input.password, account.password_hash as string))) {
        const fails = Number(account.failed_logins ?? 0) + 1;
        await admin
          .from("customer_accounts")
          .update(fails >= LOCK_AFTER ? { failed_logins: 0, locked_until: new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() } : { failed_logins: fails })
          .eq("id", account.id);
        return fail(wrong, 401);
      }
      await admin.from("customer_accounts").update({ failed_logins: 0, locked_until: null, last_login_at: new Date().toISOString() }).eq("id", account.id);
      await startSession(account.id as string);
      return ok();
    }

    if (input.action === "logout") {
      await endSession();
      return ok();
    }

    if (input.action === "reset-request") {
      // Always the same answer, so this cannot be used to find out who has an account.
      const answer = ok({ message: "If that phone has an account with an email address, we have sent a link to it. The link works for one hour." });
      if (!emailReady()) return fail("Password reset by email is not set up for this shop. Contact us and we will help.");
      const { data: account } = await admin.from("customer_accounts").select("id, name, email").eq("store_id", storeId).eq("phone_key", phoneKey(input.phone)).maybeSingle();
      if (!account?.email) return answer;
      const token = newToken();
      const saved = await admin.from("customer_resets").insert({ token_hash: tokenHash(token), account_id: account.id, expires_at: new Date(Date.now() + 3_600_000).toISOString() });
      if (saved.error) return answer;
      const shop = await storefront();
      const link = `${publicOrigin(process.env.NEXT_PUBLIC_SITE_URL, "http://localhost:3001")}/account/reset?token=${token}`;
      await sendEmail({
        to: account.email as string,
        subject: `Reset your password · ${shop.name}`,
        text: `Hi ${account.name}, open this link to choose a new password for ${shop.name}. It works once, for one hour.\n\n${link}\n\nIf you did not ask for this, ignore this email. Your password has not changed.`,
      });
      return answer;
    }

    if (input.action === "reset") {
      const { data: reset } = await admin.from("customer_resets").select("account_id, expires_at, used_at").eq("token_hash", tokenHash(input.token)).maybeSingle();
      if (!reset || reset.used_at || new Date(reset.expires_at as string).getTime() <= Date.now()) return fail("That link has expired or was already used. Ask for a new one.");
      // Marked used first, and only one request can win that update.
      const used = await admin.from("customer_resets").update({ used_at: new Date().toISOString() }).eq("token_hash", tokenHash(input.token)).is("used_at", null).select("account_id");
      if (used.error || !used.data || used.data.length === 0) return fail("That link has expired or was already used. Ask for a new one.");
      await admin.from("customer_accounts").update({ password_hash: await hashPassword(input.password), failed_logins: 0, locked_until: null }).eq("id", reset.account_id);
      // Every browser signed in with the old password is signed out.
      await admin.from("customer_sessions").delete().eq("account_id", reset.account_id);
      await startSession(reset.account_id as string);
      return ok();
    }

    const account = await currentAccount();
    if (!account) return fail("Sign in first.", 401);

    if (input.action === "profile") {
      const { error } = await admin.from("customer_accounts").update({ name: input.name, email: input.email ? input.email.toLowerCase() : null }).eq("id", account.id);
      return error ? fail("Could not save. Try again.") : ok();
    }

    if (input.action === "password") {
      const { data } = await admin.from("customer_accounts").select("password_hash").eq("id", account.id).single();
      if (!data || !(await verifyPassword(input.current, data.password_hash as string))) return fail("Your current password is not right.");
      await admin.from("customer_accounts").update({ password_hash: await hashPassword(input.password) }).eq("id", account.id);
      await admin.from("customer_sessions").delete().eq("account_id", account.id);
      await startSession(account.id);
      return ok();
    }

    if (input.action === "address-add") {
      const { count } = await admin.from("customer_addresses").select("id", { count: "exact", head: true }).eq("account_id", account.id);
      if ((count ?? 0) >= 10) return fail("You can keep 10 addresses. Remove one first.");
      const { error } = await admin.from("customer_addresses").insert({ account_id: account.id, label: input.label, name: input.name, phone: input.phone, address: input.address, city: input.city || null });
      return error ? fail("Could not save the address. Try again.") : ok();
    }

    if (input.action === "address-delete") {
      const { error } = await admin.from("customer_addresses").delete().eq("id", input.id).eq("account_id", account.id);
      return error ? fail("Could not remove the address. Try again.") : ok();
    }

    if (input.action === "wishlist") {
      const { data: sku } = await admin.from("skus").select("id").eq("code", input.code).maybeSingle();
      if (!sku) return fail("That product is no longer here.", 404);
      const result = input.on
        ? await admin.from("wishlist_items").upsert({ account_id: account.id, sku_id: sku.id }, { onConflict: "account_id,sku_id", ignoreDuplicates: true })
        : await admin.from("wishlist_items").delete().eq("account_id", account.id).eq("sku_id", sku.id);
      return result.error ? fail("Could not save that. Try again.") : ok();
    }

    // claim: add an older order to this account, proved the same way as the order page: its number and the phone on it.
    const digits = input.phone.replace(/[^0-9]/g, "");
    const { data: found } = await admin.from("orders").select("id, phone, customer_account_id").eq("store_id", storeId).ilike("number", input.number.replace(/[%_\\]/g, "")).maybeSingle();
    if (!found || digits.length < 6 || String(found.phone).replace(/[^0-9]/g, "") !== digits) return fail("No order with that number and phone.", 404);
    if (found.customer_account_id && found.customer_account_id !== account.id) return fail("That order is already in another account.");
    const { error } = await admin.from("orders").update({ customer_account_id: account.id }).eq("id", found.id);
    return error ? fail("Could not add the order. Try again.") : ok();
  } catch {
    return fail("That did not work. Try again.", 500);
  }
}
