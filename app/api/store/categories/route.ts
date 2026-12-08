import { NextResponse } from "next/server";

import { listStoreCategories } from "@/lib/server/store-catalog";

export async function GET() {
  try {
    const categories = await listStoreCategories();
    return NextResponse.json({ categories }, { headers: { "Cache-Control": "public, max-age=30" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not load categories";
    return NextResponse.json({ error: message }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
