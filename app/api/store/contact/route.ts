import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminClient } from "@/lib/server/admin";
import { HOUR, TOO_MANY, clientAddress, takeRate } from "@/lib/server/rate-limit";
import { storeSlug } from "@/lib/server/store-catalog";
import { notReady } from "@/lib/store/content";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(60),
  phone: z.string().trim().min(6).max(20),
  message: z.string().trim().min(1).max(2000),
  // Left empty by people. A filled-in value means a form-filling robot.
  website: z.string().max(200).optional().default(""),
});

/** POST /api/store/contact: a message from the contact page. The team reads it in the dashboard under Messages. */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Fill in your name, a phone number and a message of up to 2,000 characters." }, { status: 400 });
  // Tell the robot it worked, and keep nothing.
  if (parsed.data.website) return NextResponse.json({ ok: true });
  // The database caps messages per phone, but a robot can make up phones.
  if (!(await takeRate("contact-ip", clientAddress(request), 10, HOUR))) return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  const { error } = await createAdminClient().rpc("submit_store_message", {
    p_store: await storeSlug(),
    p_name: parsed.data.name,
    p_phone: parsed.data.phone,
    p_body: parsed.data.message,
  });
  if (error) {
    // The inbox has not been set up in the database yet: the page falls back to keeping the note with the cart.
    if (notReady(error)) return NextResponse.json({ error: "Messages are not available yet.", notReady: true }, { status: 503 });
    const text = error.message.trim();
    return NextResponse.json({ error: error.code === "P0001" && text ? `${text[0].toUpperCase()}${text.slice(1)}.` : "Could not send the message. Try again." }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
