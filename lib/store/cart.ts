export type CartLine = { code: string; qty: number };

const KEY = "zaroori-cart";
const NOTE_KEY = "zaroori-note";

/** Why this line cannot be ordered as it stands, or null when it can. */
export function stockProblem(stock: number, qty: number): string | null {
  if (stock < 1) return "Sold out. Remove it to order.";
  return qty > stock ? `Only ${stock} left. Lower the number.` : null;
}

export function readCart(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((line) => {
      if (!line || typeof line !== "object") return [];
      const code = (line as { code?: unknown }).code;
      const qty = (line as { qty?: unknown }).qty;
      if (typeof code !== "string" || !code || typeof qty !== "number" || qty < 1) return [];
      return [{ code, qty: Math.min(99, Math.floor(qty)) }];
    });
  } catch {
    return [];
  }
}

function write(lines: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event("zaroori-cart"));
}

export function addToCart(code: string, qty: number) {
  const lines = readCart();
  const hit = lines.find((l) => l.code === code);
  const next = Math.min(99, Math.max(1, Math.floor(qty)));
  if (hit) hit.qty = Math.min(99, hit.qty + next);
  else lines.push({ code, qty: next });
  write(lines);
}

export function setQty(code: string, qty: number) {
  const next = Math.floor(qty);
  const lines = next < 1 ? readCart().filter((l) => l.code !== code) : readCart().map((l) => (l.code === code ? { code, qty: Math.min(99, next) } : l));
  write(lines);
}

export function cartCount(): number {
  return readCart().reduce((n, l) => n + l.qty, 0);
}

export function subscribeCart(cb: () => void) {
  window.addEventListener("zaroori-cart", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("zaroori-cart", cb);
    window.removeEventListener("storage", cb);
  };
}

export function readNote(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(NOTE_KEY) ?? "";
}

export function saveNote(note: string) {
  const text = note.trim();
  if (text) localStorage.setItem(NOTE_KEY, text);
  else localStorage.removeItem(NOTE_KEY);
}

export function clearCart() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(NOTE_KEY);
  window.dispatchEvent(new Event("zaroori-cart"));
}

const OPEN = "zaroori-cart-open";

/** Slides the cart panel in from the side, on whichever page the shopper is. */
export function openCart() {
  window.dispatchEvent(new Event(OPEN));
}

export function subscribeCartOpen(cb: () => void) {
  window.addEventListener(OPEN, cb);
  return () => window.removeEventListener(OPEN, cb);
}
