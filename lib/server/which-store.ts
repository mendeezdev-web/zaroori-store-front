import "server-only";

import { headers } from "next/headers";
import { cache } from "react";

import { createAdminClient } from "@/lib/server/admin";
import { publicOrigin } from "@/lib/site-url";
import { cleanBase, cleanHost, readHost } from "@/lib/store/host";

/** The store this website shows when the address does not name one. */
function defaultSlug(): string {
  return (process.env.STORE_SLUG || "zaroori").trim().toLowerCase();
}

/** Set STORE_BASE_DOMAIN (for example yourshop.com) to serve every store from this one website. Empty keeps one store per website. */
export function sharedDomain(): string {
  return cleanBase(process.env.STORE_BASE_DOMAIN);
}

// A store's own domain is looked up in the database. Remembered for a minute so every page view does not ask again.
const byDomain = new Map<string, { slug: string | null; until: number }>();

async function slugForDomain(host: string): Promise<string | null> {
  const known = byDomain.get(host);
  if (known && known.until > Date.now()) return known.slug;
  let slug: string | null = null;
  try {
    const { data } = await createAdminClient().from("stores").select("slug").in("website_url", [`https://${host}`, `https://www.${host}`, `https://${host.replace(/^www\./, "")}`]).limit(1).maybeSingle();
    slug = (data?.slug as string | undefined) ?? null;
  } catch {
    slug = null;
  }
  if (byDomain.size > 500) byDomain.clear();
  byDomain.set(host, { slug, until: Date.now() + 60_000 });
  return slug;
}

const requestHost = cache(async (): Promise<string> => cleanHost((await headers()).get("host")));

/**
 * Which store this request is for.
 * Without STORE_BASE_DOMAIN it is always the one in STORE_SLUG, and pages can still be built ahead of time.
 * With it, kids.yourshop.com is the store "kids", a store's own domain is matched to that store,
 * and anything else (the shared domain itself, preview links) is the main store.
 */
export const storeSlug = cache(async (): Promise<string> => {
  const base = sharedDomain();
  if (!base) return defaultSlug();
  const found = readHost(await requestHost(), base);
  if (found.kind === "store") return found.slug;
  if (found.kind === "other") return (await slugForDomain(found.host)) ?? defaultSlug();
  return defaultSlug();
});

/** This website's address, for links in emails and page details. Follows the address the visitor used when stores share one website. */
export async function siteOrigin(): Promise<string> {
  const fixed = publicOrigin(process.env.NEXT_PUBLIC_SITE_URL, "http://localhost:3001");
  if (!sharedDomain()) return fixed;
  const host = await requestHost();
  if (!host) return fixed;
  return `${host === "localhost" || host.endsWith(".localhost") || host === "127.0.0.1" ? "http" : "https"}://${host}`;
}
