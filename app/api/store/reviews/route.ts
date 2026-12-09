import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminClient } from "@/lib/server/admin";
import { storeSlug } from "@/lib/server/store-catalog";
import { notReady } from "@/lib/store/content";

const bodySchema = z.object({
  code: z.string().trim().min(1).max(40),
  number: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(6).max(20),
  rating: z.number().int().min(1).max(5),
  name: z.string().trim().min(1).max(60),
  body: z.string().trim().max(1000).optional().default(""),
});

/** POST /api/store/reviews: a review from someone who bought the product. It shows on the site once the store approves it. */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Fill in your name, a star rating, your order number and phone." }, { status: 400 });
  const { error } = await createAdminClient().rpc("submit_store_review", {
    p_store: await storeSlug(),
    p_code: parsed.data.code,
    p_number: parsed.data.number,
    p_phone: parsed.data.phone,
    p_rating: parsed.data.rating,
    p_body: parsed.data.body,
    p_name: parsed.data.name,
  });
  if (error) {
    if (notReady(error)) return NextResponse.json({ error: "Reviews are not available yet." }, { status: 400 });
    const text = error.message.trim();
    return NextResponse.json({ error: error.code === "P0001" && text ? `${text[0].toUpperCase()}${text.slice(1)}.` : "Could not save the review. Try again." }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
