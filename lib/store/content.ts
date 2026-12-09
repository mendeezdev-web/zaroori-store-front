// Menus and plain-text pages as the website reads them. Pure, safe on the client.

export type MenuItem = { label: string; href: string };

/** A path on this site ("/shop") or a full https link. Anything else is dropped, so a menu cannot run script. */
export function safeHref(href: string): boolean {
  if (/^\/(?!\/)[A-Za-z0-9\-._~/?=&%#]*$/.test(href)) return true;
  try {
    return new URL(href).protocol === "https:";
  } catch {
    return false;
  }
}

export function readMenu(value: unknown): MenuItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    const label = typeof raw?.label === "string" ? raw.label.trim() : "";
    const href = typeof raw?.href === "string" ? raw.href.trim() : "";
    return label && safeHref(href) ? [{ label, href }] : [];
  });
}

export type TextBlock = { kind: "heading" | "paragraph"; text: string };

/** Page text is plain. A blank line starts a new paragraph, and a line starting with "# " is a heading. */
export function textBlocks(body: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length > 0) blocks.push({ kind: "paragraph", text: paragraph.join("\n") });
    paragraph = [];
  };
  for (const raw of body.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (line.startsWith("# ")) {
      flush();
      blocks.push({ kind: "heading", text: line.slice(2).trim() });
    } else if (line.trim() === "") flush();
    else paragraph.push(line);
  }
  flush();
  return blocks;
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True when the database has not had the commerce update yet, so the site should fall back to how it worked before. */
export function notReady(error: { message?: string; code?: string } | null | undefined): boolean {
  if (!error) return false;
  if (["42P01", "42703", "42883", "PGRST202", "PGRST204", "PGRST205"].includes(error.code ?? "")) return true;
  return /does not exist|schema cache|could not find the (table|function|column)/i.test(error.message ?? "");
}
