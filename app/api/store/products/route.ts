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
    const message = err instanceof Error ? err.message : "Could not load products";
    return NextResponse.json({ error: message }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
