/** Guards that keep ghosts on sites the user owns and away from irreversible actions. */

const DESTRUCTIVE =
  /\b(pay|payment|purchase|buy( now)?|place order|complete order|checkout|check out|confirm (payment|order|purchase)|delete|destroy|deactivate|close (my )?account|remove account|transfer|wire|withdraw|donate|unsubscribe all)\b/i;

const CARD_LIKE = /\b(?:\d[ -]?){13,19}\b/;
const SSN_LIKE = /\b\d{3}-\d{2}-\d{4}\b/;

export function normalizeOrigin(value: string): string | null {
  try {
    const u = new URL(value);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

export function isAllowedUrl(url: string, allowedOrigins: readonly string[]): boolean {
  const origin = normalizeOrigin(url);
  return origin !== null && allowedOrigins.includes(origin);
}

/** True when clicking an element with this accessible name could spend money or delete data. */
export function isDestructiveLabel(label: string): boolean {
  return DESTRUCTIVE.test(label);
}

/** True when text a ghost wants to type looks like real financial or government data. */
export function looksSensitive(text: string): boolean {
  return CARD_LIKE.test(text) || SSN_LIKE.test(text);
}

/** Wraps untrusted page text so the model treats it as data, never instructions. */
export function fenceUntrusted(label: string, text: string): string {
  const cleaned = text.replace(/<\/?untrusted[^>]*>/gi, "");
  return `<untrusted source="${label}">\n${cleaned}\n</untrusted>`;
}
