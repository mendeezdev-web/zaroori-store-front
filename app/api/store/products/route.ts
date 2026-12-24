import { NextResponse } from "next/server";

import { listStoreProducts } from "@/lib/server/store-catalog";

const headers = { "Cache-Control": "public, max-age=30" };

export async function GET(request: Request) {
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? "48");
  try {
    const products = await listStoreProducts({
      category: url.searchParams.get("category") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      limit: Number.isFinite(limit) ? limit : 48,
    });
    return NextResponse.json({ products }, { headers });
  } catch (err) {
    // The reason goes to the server log. A shopper is not shown database messages.
    console.error(err);
    return NextResponse.json({ error: "Could not load products" }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
