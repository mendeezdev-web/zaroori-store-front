// Works out which store a web address belongs to. Pure, so it can be checked without a server.

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** "Shop.Example.com:443" becomes "shop.example.com". */
export function cleanHost(host: string | null | undefined): string {
  return (host ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
}

/** The shared domain every store hangs off, from the STORE_BASE_DOMAIN setting. Empty means one store per website, as before. */
export function cleanBase(value: string | undefined): string {
  const base = cleanHost((value ?? "").replace(/^https?:\/\//i, "").replace(/\/.*$/, "")).replace(/^\*?\./, "");
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(base) || base === "localhost" ? base : "";
}

export type HostKind =
  /** The shared domain itself, or www: the main store. */
  | { kind: "main" }
  /** kids.yourshop.com: the store whose link is "kids". */
  | { kind: "store"; slug: string }
  /** Any other address: a store's own domain, a preview link, or a developer's machine. */
  | { kind: "other"; host: string };

export function readHost(hostInput: string | null | undefined, base: string): HostKind {
  const host = cleanHost(hostInput);
  if (!host || !base) return { kind: "main" };
  if (host === base || host === `www.${base}`) return { kind: "main" };
  if (host.endsWith(`.${base}`)) {
    const prefix = host.slice(0, -(base.length + 1));
    if (SLUG.test(prefix) && prefix.length <= 48) return { kind: "store", slug: prefix };
  }
  return { kind: "other", host };
}
