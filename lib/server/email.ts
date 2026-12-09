import "server-only";

export type EmailResult = { ok: true } | { ok: false; error: string; notSetUp?: boolean };

/** True when the two settings email needs are present. */
export function emailReady(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Sends one plain-text email through Resend (https://resend.com).
 * Needs RESEND_API_KEY and EMAIL_FROM (an address on a domain verified with Resend). Without them nothing is sent.
 */
export async function sendEmail(message: { to: string; subject: string; text: string }): Promise<EmailResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { ok: false, notSetUp: true, error: "Email is not set up. Add RESEND_API_KEY and EMAIL_FROM to this app's environment." };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [message.to], subject: message.subject, text: message.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return { ok: true };
    const detail = await res.text().catch(() => "");
    return { ok: false, error: `The email service answered ${res.status}. ${detail.slice(0, 160)}`.trim() };
  } catch {
    return { ok: false, error: "The email service could not be reached." };
  }
}
