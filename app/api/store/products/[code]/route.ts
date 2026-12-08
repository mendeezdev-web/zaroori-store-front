import { NextResponse } from "next/server";

import { getStoreProduct } from "@/lib/server/store-catalog";

const headers = { "Cache-Control": "public, max-age=30" };

export async function GET(_request: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  try {
    const product = await getStoreProduct(decodeURIComponent(code));
    if (!product) return NextResponse.json({ error: "Not listed" }, { status: 404, headers });
    return NextResponse.json({ product }, { headers });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not load the product";
    return NextResponse.json({ error: message }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
