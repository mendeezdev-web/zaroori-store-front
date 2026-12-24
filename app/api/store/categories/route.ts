import { NextResponse } from "next/server";

import { listStoreCategories } from "@/lib/server/store-catalog";

export async function GET() {
  try {
    const categories = await listStoreCategories();
    return NextResponse.json({ categories }, { headers: { "Cache-Control": "public, max-age=30" } });
  } catch (err) {
    // The reason goes to the server log. A shopper is not shown database messages.
    console.error(err);
    return NextResponse.json({ error: "Could not load categories" }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
