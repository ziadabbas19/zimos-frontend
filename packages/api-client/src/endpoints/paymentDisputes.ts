/**
 * Payment disputes — chargebacks on online payments (backend: src/modules/paymentDisputes,
 * STORE_FEATURES payment_disputes; 404 FEATURE_UNAVAILABLE while it is off).
 *
 * The gateways send no dispute in their webhooks: the merchant records each one
 * from the gateway's dashboard.
 *
 *   GET   /workspaces/:ws/payment-disputes?status=&from=&to=&orderId=&before=&limit=
 *         (orders.view) → { disputes, nextBefore }, newest opened first. status "open" is
 *         needs_response and under_review together; from/to bound the day it was opened.
 *   GET   /:id                        → { dispute }
 *   POST  /  PaymentDisputeCreate      (refunds.manage) → 201 { dispute }
 *         422 on `amount` above what was paid, on `providerCode` when the order has no
 *         online payment; 409 DISPUTE_ALREADY_OPEN while the order has an open one.
 *   PATCH /:id PaymentDisputeUpdate    (refunds.manage) → { dispute }
 *
 * Amounts are integer minor units, in the order's currency.
 */
import type { ApiClient } from "../client";

export type PaymentDisputeReason = "fraudulent" | "not_received" | "not_as_described" | "duplicate" | "other";
export type PaymentDisputeStatus = "needs_response" | "under_review" | "won" | "lost" | "accepted";

export const PAYMENT_DISPUTE_REASONS: readonly PaymentDisputeReason[] = ["fraudulent", "not_received", "not_as_described", "duplicate", "other"];
export const PAYMENT_DISPUTE_STATUSES: readonly PaymentDisputeStatus[] = ["needs_response", "under_review", "won", "lost", "accepted"];
/** Still running at the bank: the others are closed. */
export const OPEN_DISPUTE_STATUSES: readonly PaymentDisputeStatus[] = ["needs_response", "under_review"];

export interface PaymentDispute {
  id: string;
  orderId: string;
  orderNumber: string | null;
  /** Null when the order had no online payment to name. */
  paymentId: string | null;
  providerCode: string;
  amount: number;
  currency: string;
  reason: PaymentDisputeReason;
  status: PaymentDisputeStatus;
  openedAt: string;
  /** The gateway's deadline, a day ("2027-01-05"). */
  respondBy: string | null;
  /** Set while it is won, lost or accepted. */
  closedAt: string | null;
  note: string | null;
  recordedBy: { id: string; name: string | null } | null;
  statusHistory: Array<{ status: PaymentDisputeStatus; at: string; userId: string | null }>;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentDisputePage {
  disputes: PaymentDispute[];
  nextBefore: string | null;
}

export interface PaymentDisputeQuery {
  status?: PaymentDisputeStatus | "open";
  from?: string;
  to?: string;
  orderId?: string;
  before?: string | null;
  limit?: number;
}

export interface PaymentDisputeCreate {
  orderId: string;
  amount: number;
  reason: PaymentDisputeReason;
  paymentId?: string;
  /** Read only when the order has no online payment. */
  providerCode?: string;
  openedAt?: string;
  respondBy?: string | null;
  note?: string | null;
}

export interface PaymentDisputeUpdate {
  status?: PaymentDisputeStatus;
  respondBy?: string | null;
  note?: string | null;
}

const base = (workspaceId: string) => `/workspaces/${workspaceId}/payment-disputes`;

export function paymentDisputesList(client: ApiClient, workspaceId: string, query: PaymentDisputeQuery = {}): Promise<PaymentDisputePage> {
  const qs = new URLSearchParams();
  for (const key of ["status", "from", "to", "orderId", "before"] as const) {
    const value = query[key];
    if (value) qs.set(key, value);
  }
  if (query.limit) qs.set("limit", String(query.limit));
  const s = qs.toString();
  return client.request<PaymentDisputePage>(`${base(workspaceId)}${s ? `?${s}` : ""}`);
}

export async function paymentDisputeGet(client: ApiClient, workspaceId: string, disputeId: string): Promise<PaymentDispute> {
  return (await client.request<{ dispute: PaymentDispute }>(`${base(workspaceId)}/${disputeId}`)).dispute;
}

export async function paymentDisputeCreate(client: ApiClient, workspaceId: string, body: PaymentDisputeCreate): Promise<PaymentDispute> {
  return (await client.request<{ dispute: PaymentDispute }>(base(workspaceId), { method: "POST", body, idempotent: true })).dispute;
}

export async function paymentDisputeUpdate(client: ApiClient, workspaceId: string, disputeId: string, body: PaymentDisputeUpdate): Promise<PaymentDispute> {
  return (await client.request<{ dispute: PaymentDispute }>(`${base(workspaceId)}/${disputeId}`, { method: "PATCH", body })).dispute;
}
