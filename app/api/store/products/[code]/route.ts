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
    // The reason goes to the server log. A shopper is not shown database messages.
    console.error(err);
    return NextResponse.json({ error: "Could not load the product" }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
