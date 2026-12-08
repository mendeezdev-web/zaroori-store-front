import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/server/admin";

function fields(json: unknown): { number: string; phone: string } | string {
  if (!json || typeof json !== "object") return "Send JSON.";
  const number = String((json as { number?: unknown }).number ?? "").trim();
  const phone = String((json as { phone?: unknown }).phone ?? "").trim();
  if (number.length < 4 || number.length > 40) return "Order number is required.";
  if (phone.length < 6 || phone.length > 20) return "Phone is required.";
  return { number, phone };
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Send JSON." }, { status: 400 });
  }
  const parsed = fields(json);
  if (typeof parsed === "string") return NextResponse.json({ error: parsed }, { status: 400 });

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("lookup_store_order", {
    p_number: parsed.number,
    p_phone: parsed.phone,
  });
  if (error) return NextResponse.json({ error: "Could not look up that order." }, { status: 400 });
  if (!data) return NextResponse.json({ error: "No order with that number and phone." }, { status: 404 });
  return NextResponse.json(data);
}
