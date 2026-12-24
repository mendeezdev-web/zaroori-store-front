import { trackPixel } from "@/lib/store/pixels";

// Orders placed with no connection wait here and are sent, once each, when the phone is back online.
const KEY = "zaroori-pending-orders";

export type PendingOrder = { id: string; payload: Record<string, unknown>; at: number };

export function readPending(): PendingOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? (raw as PendingOrder[]).filter((o) => o && typeof o.id === "string" && o.payload) : [];
  } catch {
    return [];
  }
}

function write(list: PendingOrder[]) {
  if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("zaroori-pending"));
}

export function queueOrder(payload: Record<string, unknown>) {
  // The checkout id is unique per started checkout, so it also stops the same order being queued twice.
  const id = typeof payload.checkout === "string" ? payload.checkout : crypto.randomUUID();
  const list = readPending().filter((o) => o.id !== id);
  list.push({ id, payload, at: Date.now() });
  write(list);
}

/** A failed fetch, as opposed to the server answering with an error. */
export function isOffline(err: unknown): boolean {
  return (typeof navigator !== "undefined" && navigator.onLine === false) || err instanceof TypeError;
}

let flushing = false;

/** Sends each waiting order. Keeps the ones that fail for lack of a connection; drops the ones the server refuses. */
export async function flushPending(): Promise<{ sent: string[]; refused: number }> {
  const result = { sent: [] as string[], refused: 0 };
  if (flushing || typeof window === "undefined") return result;
  flushing = true;
  try {
    for (const order of readPending()) {
      try {
        const res = await fetch("/api/store/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(order.payload) });
        const body = (await res.json().catch(() => ({}))) as { number?: string; total?: number };
        if (res.ok && body.number) {
          result.sent.push(body.number);
          const items = (order.payload.items ?? []) as { code: string }[];
          trackPixel("Purchase", { value: body.total == null ? undefined : Number(body.total), id: body.number, codes: items.map((item) => item.code) });
        }
        // Busy or limited: not a refusal, so it waits for the next try.
        else if (res.status >= 500 || res.status === 429) continue;
        else result.refused += 1;
        write(readPending().filter((o) => o.id !== order.id));
      } catch {
        break;
      }
    }
  } finally {
    flushing = false;
  }
  return result;
}
