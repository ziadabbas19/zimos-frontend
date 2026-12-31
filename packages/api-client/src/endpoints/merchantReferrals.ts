/**
 * The merchant's own "Refer & earn" (backend src/modules/referrals/merchantReferrals,
 * STORE_FEATURES merchant_referrals). Not the shoppers' "invite a friend"
 * (customerReferrals.ts) nor the marketers' links.
 *
 * A store owner's own code: a new merchant who opens a store with it earns
 * them a share of every subscription payment. The code is the account's, the
 * same one in each of their stores. Owners only (403 for the rest of the team).
 *
 *   GET  /workspaces/:ws/merchant-referrals?limit=&offset= → MerchantReferrals
 *   POST /workspaces/:ws/merchant-referrals/code           → the same, with the code made (or the one there was)
 *
 * Money is integer minor units.
 */
import { ApiError, type ApiClient } from "../client";

/** On its trial, paying, paid once and no longer, or none of these yet. */
export type ReferredStoreState = "joined" | "trial" | "subscribed" | "stopped";

export interface ReferredStore {
  id: string;
  name: string;
  joinedAt: string;
  state: ReferredStoreState;
  /** What it has earned the referrer so far, one line a currency; empty before its first payment. */
  earned: { currency: string; amount: number }[];
}

export interface MerchantReferrals {
  /** Null until it is asked for. */
  code: string | null;
  /** False once the console switched it off: it can't be entered and earns nothing new. */
  active: boolean;
  /** The share in basis points (3000 = 30%), and on how many payments of a store; null for every one. */
  share: { rateBp: number; payments: number | null };
  /** One line a currency: waiting to be paid, and paid already. */
  totals: { currency: string; pending: number; paid: number }[];
  /** Newest first. */
  stores: ReferredStore[];
  total: number;
}

const base = (workspaceId: string) => `/workspaces/${workspaceId}/merchant-referrals`;

export function merchantReferralsGet(client: ApiClient, workspaceId: string, offset = 0): Promise<MerchantReferrals> {
  return client.request<MerchantReferrals>(`${base(workspaceId)}${offset ? `?offset=${offset}` : ""}`);
}

export function merchantReferralsMakeCode(client: ApiClient, workspaceId: string): Promise<MerchantReferrals> {
  return client.request<MerchantReferrals>(`${base(workspaceId)}/code`, { method: "POST" });
}

/** Whether a store was refused only because of the code it was opened with (REFERRAL_CODE_INVALID, _OWN, _NEW_MERCHANTS_ONLY…). */
export function isReferralCodeRefused(err: unknown): boolean {
  return err instanceof ApiError && (err.code?.startsWith("REFERRAL_CODE_") ?? false);
}
