function isLocal(url: string) {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url);
}

function clean(url: string) {
  return url.replace(/\/$/, "");
}

/** This app's public origin. An explicit URL wins, except localhost on Vercel. */
export function publicOrigin(explicit: string | undefined, local: string) {
  const set = explicit ? clean(explicit) : "";
  const onVercel = Boolean(process.env.VERCEL);
  if (set && !(onVercel && isLocal(set))) return set;
  const host =
    (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    process.env.VERCEL_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (host) return `https://${host}`;
  return set || local;
}

/** The other app. Empty on Vercel until its real origin is set, so production never links to localhost. */
export function linkedOrigin(explicit: string | undefined, local: string) {
  const set = explicit ? clean(explicit) : "";
  const onVercel = Boolean(process.env.VERCEL);
  if (set && !(onVercel && isLocal(set))) return set;
  return onVercel ? "" : set || local;
}
