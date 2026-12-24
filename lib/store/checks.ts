// Checks on what a customer types. Pure, safe on the client and the server.

/** The same phone, however it was typed. Keep in step with public.phone_key in the database. */
export function phoneKey(phone: string): string {
  const d = phone.replace(/[^0-9]/g, "");
  if (d.startsWith("0092") && d.length >= 12) return `0${d.slice(4)}`;
  if (d.startsWith("92") && d.length === 12) return `0${d.slice(2)}`;
  if (d.startsWith("3") && d.length === 10) return `0${d}`;
  return d;
}

/** A Pakistani mobile number as 03XXXXXXXXX, or null. Takes +92, 0092, spaces, dashes and Urdu digits. */
export function pkMobile(input: string): string | null {
  const text = input.trim().replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0xf));
  if (!/^[\d\s()+.-]+$/.test(text)) return null;
  let d = text.replace(/\D/g, "");
  if (d.startsWith("0092")) d = d.slice(4);
  else if (d.startsWith("92") && d.length >= 12) d = d.slice(2);
  // Also covers "+92 0300 …", a common slip.
  if (d.length === 10 && d.startsWith("3")) d = `0${d}`;
  return /^03\d{9}$/.test(d) ? d : null;
}

export const PHONE_HELP = "Enter a Pakistani mobile number, like 0300 1234567.";

/** A "name" that carries a link, an email address or a long number: the sign of junk sent to someone else through our emails. */
export function badName(name: string): boolean {
  return name.length > 80 || /https?:|www\.|:\/\/|[@<>]|\d{5,}|\b[\w-]+\.(com|net|org|pk|io|co|info|xyz|shop|link|online|ru|cn|top)\b/i.test(name);
}

export const NAME_HELP = "Enter your name, without links or numbers.";

/** The number for a WhatsApp link (923XXXXXXXXX), only when the store's phone setting is one Pakistani mobile number. */
export function waNumber(phone: string | null | undefined): string | null {
  const mobile = phone ? pkMobile(phone) : null;
  return mobile ? `92${mobile.slice(1)}` : null;
}

export function waLink(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** A database message ("that order was cancelled") as a sentence. */
export function sentence(message: string): string {
  const text = message.trim();
  return text ? `${text[0].toUpperCase()}${text.slice(1)}${/[.!?]$/.test(text) ? "" : "."}` : "That did not work.";
}

/** The most pieces one website order can hold, so that one prank order cannot take a whole shelf. */
export const MAX_PIECES = 60;
export const TOO_BIG = `One order can hold up to ${MAX_PIECES} pieces. For more, contact us.`;

/** The same basket gives the same text, whatever order the lines are in. */
export function basketKey(items: { code: string; qty: number }[]): string {
  const total = new Map<string, number>();
  for (const item of items) total.set(item.code, (total.get(item.code) ?? 0) + item.qty);
  return [...total].map(([code, qty]) => `${code}:${qty}`).sort().join(",");
}
