// Calls the account API from the browser.

export async function accountPost(body: Record<string, unknown>): Promise<{ ok: true; message?: string } | { ok: false; error: string }> {
  try {
    const res = await fetch("/api/store/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; message?: string } | null;
    if (!res.ok || !json?.ok) return { ok: false, error: json?.error || "That did not work. Try again." };
    return { ok: true, message: json.message };
  } catch {
    return { ok: false, error: "Could not reach the shop. Check your connection and try again." };
  }
}

export type SavedAddress = { id: string; label: string; name: string; phone: string; address: string; city: string | null };
export type AccountInfo = { account: { name: string; phone: string; email: string | null } | null; addresses?: SavedAddress[]; wishlist?: string[] };

export async function accountInfo(): Promise<AccountInfo> {
  try {
    const res = await fetch("/api/store/account", { cache: "no-store" });
    if (!res.ok) return { account: null };
    return (await res.json()) as AccountInfo;
  } catch {
    return { account: null };
  }
}
