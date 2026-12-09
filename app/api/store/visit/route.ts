import { createAdminClient } from "@/lib/server/admin";
import { storeSlug } from "@/lib/server/store-catalog";

/**
 * POST /api/store/visit  { session, path, referrer }
 * Counts a page view against a random id kept in the browser tab. No name, phone or address is sent.
 * Always answers 204: a page view that cannot be counted must not show the visitor an error.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { session?: unknown; path?: unknown; referrer?: unknown };
    const session = typeof body.session === "string" ? body.session : "";
    const path = typeof body.path === "string" && body.path.startsWith("/") ? body.path.slice(0, 200) : "/";
    // Keep only the site a visitor came from, never the full address they were on.
    let referrer = "";
    if (typeof body.referrer === "string" && body.referrer) {
      try {
        referrer = new URL(body.referrer).hostname;
      } catch {
        referrer = "";
      }
    }
    if (/^[A-Za-z0-9_-]{8,64}$/.test(session)) {
      await createAdminClient().rpc("track_store_visit", { p_store: storeSlug(), p_session: session, p_path: path, p_referrer: referrer });
    }
  } catch {
    // Not counted. Nothing for the visitor to do about it.
  }
  return new Response(null, { status: 204 });
}
