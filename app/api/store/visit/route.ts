import { createAdminClient } from "@/lib/server/admin";
import { storeSlug } from "@/lib/server/store-catalog";
import { notReady } from "@/lib/store/content";

/**
 * POST /api/store/visit  { session, path, referrer, utm }
 * Counts a page view against a random id kept in the browser tab. No name, phone or address is sent.
 * Also notes the campaign in the link (utm_source) and the city the network reports, to show where visits come from.
 * Always answers 204: a page view that cannot be counted must not show the visitor an error.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { session?: unknown; path?: unknown; referrer?: unknown; utm?: unknown };
    const utm = typeof body.utm === "string" ? body.utm.trim().slice(0, 60) : "";
    // The hosting platform adds the visitor's city to the request. It is a rough guess from the network, not a location.
    let city = "";
    try {
      city = decodeURIComponent(request.headers.get("x-vercel-ip-city") ?? "").slice(0, 60);
    } catch {
      city = "";
    }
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
      const admin = createAdminClient();
      const base = { p_store: await storeSlug(), p_session: session, p_path: path, p_referrer: referrer };
      const { error } = await admin.rpc("track_store_visit", { ...base, p_utm: utm || null, p_city: city || null });
      // Before the second database update the function takes four values.
      if (error && notReady(error)) await admin.rpc("track_store_visit", base);
    }
  } catch {
    // Not counted. Nothing for the visitor to do about it.
  }
  return new Response(null, { status: 204 });
}
