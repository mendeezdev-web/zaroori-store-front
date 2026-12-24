import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/server/admin";
import { HOUR, TOO_MANY, clientAddress, giveBackRate, takeRate } from "@/lib/server/rate-limit";
import { storeSlug } from "@/lib/server/store-catalog";
import { notReady } from "@/lib/store/content";

const headers = { "Cache-Control": "private, no-store" };

/** POST /api/store/gift-card { code }: says what is left on a gift card. Changes nothing. */
export async function POST(request: Request) {
  let code = "";
  try {
    const body = (await request.json()) as { code?: unknown };
    code = typeof body.code === "string" ? body.code.trim().slice(0, 40) : "";
  } catch {
    return NextResponse.json({ error: "Send JSON." }, { status: 400, headers });
  }
  if (code.length < 4) return NextResponse.json({ error: "Enter the gift card code." }, { status: 400, headers });
  // A gift card code is money, so guessing them is limited. A good code is not counted.
  const address = clientAddress(request);
  if (!(await takeRate("gift-ip", address, 20, HOUR))) return NextResponse.json({ error: TOO_MANY }, { status: 429, headers });
  const { data, error } = await createAdminClient().rpc("check_gift_card", { p_store: await storeSlug(), p_code: code });
  if (error) return NextResponse.json({ error: notReady(error) ? "Gift cards are not available yet." : "Could not check that gift card." }, { status: 400, headers });
  const card = data as { error?: string; code?: string; balance?: number };
  if (card.error) return NextResponse.json({ error: card.error }, { status: 400, headers });
  await giveBackRate("gift-ip", address);
  return NextResponse.json({ code: card.code, balance: Number(card.balance) }, { headers });
}
