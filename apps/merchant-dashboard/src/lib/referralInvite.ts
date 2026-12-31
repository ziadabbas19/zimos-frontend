import { MERCHANT_REFERRALS_ENABLED } from "./features";

/**
 * The code of an invite link (/register?ref=CODE, "Refer & earn"), kept from
 * the sign-up page until the store is made: the email code, Google and the
 * plan page stand between the two, and a merchant may finish another day.
 */
const KEY = "zimos.referralInvite";
const KEPT_FOR = 30 * 24 * 60 * 60 * 1000;
const CODE = /^[A-Z0-9][A-Z0-9-]{2,31}$/;

export const REFERRAL_PARAM = "ref";

/** The link a merchant sends. */
export function referralLink(code: string): string {
  return `${window.location.origin}/register?${REFERRAL_PARAM}=${encodeURIComponent(code)}`;
}

/** Keeps the code of a link, the last one opened, and gives back the one in force. */
export function rememberReferral(value: string | null): string | null {
  if (!MERCHANT_REFERRALS_ENABLED) return null;
  const code = (value ?? "").trim().toUpperCase();
  if (!CODE.test(code)) return recallReferral();
  try {
    localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    // Private mode: the code can still be typed on the plans page.
  }
  return code;
}

export function recallReferral(): string | null {
  if (!MERCHANT_REFERRALS_ENABLED) return null;
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as { code?: unknown; at?: unknown } | null;
    if (!kept || typeof kept.code !== "string" || typeof kept.at !== "number") return null;
    return CODE.test(kept.code) && Date.now() - kept.at < KEPT_FOR ? kept.code : null;
  } catch {
    return null;
  }
}

export function forgetReferral() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to forget.
  }
}
