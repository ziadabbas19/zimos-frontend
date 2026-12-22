/**
 * Point of sale: the dashboard's till (backend pos/, STORE_FEATURES pos; 404
 * FEATURE_UNAVAILABLE while off). Every route needs orders.manage.
 *
 * A sale is an order (source "pos") made already paid, handed over and completed,
 * its units taken from the location it was rung up at. Cash is taken at the till;
 * "card" is the shop's own card machine and is only recorded. Refunds and returns
 * go through the order like any other.
 *
 *   GET  /workspaces/:ws/pos/locations                        → { locations }
 *   GET  /workspaces/:ws/pos/products?locationId&q&limit      → { location, products }
 *   POST /workspaces/:ws/pos/sales/preview                    → { preview } (nothing saved)
 *   POST /workspaces/:ws/pos/sales (Idempotency-Key)          → 201 { sale }
 *   GET  /workspaces/:ws/pos/sales/:orderId                   → { sale } (the receipt again)
 *
 * A price of a line (unitPriceAmount) and a discount typed by hand (discountAmount)
 * need discounts.manage (403 otherwise). Refusals: 409 INSUFFICIENT_STOCK_AT_LOCATION
 * [{ variantId, requested, free }], 409 INSUFFICIENT_STOCK, 422 CASH_SHORT
 * { totalAmount, cashReceivedAmount }, 409 LOCATION_ARCHIVED, 422 INVALID_PHONE.
 *
 * Money is in minor units.
 */
import type { ApiClient } from "../client";

export type PosPaymentMethod = "cash" | "card";

export interface PosLocation {
  id: string;
  name: string;
  address: string | null;
  isDefault: boolean;
}

export interface PosVariant {
  variantId: string;
  sku: string | null;
  barcode: string | null;
  optionValues: Record<string, string> | null;
  priceAmount: number;
  compareAtAmount: number | null;
  currency: string;
  imageUrl: string | null;
  /** Units the till can sell at the location now. */
  available: number;
}

export interface PosProduct {
  productId: string;
  name: string;
  imageUrl: string | null;
  variants: PosVariant[];
}

export interface PosProductSearch {
  location: { id: string; name: string; isDefault: boolean };
  products: PosProduct[];
}

export interface PosSaleLineInput {
  variantId: string;
  quantity: number;
  /** A price typed at the till (discounts.manage). */
  unitPriceAmount?: number;
}

export interface PosSaleInput {
  locationId: string;
  items: PosSaleLineInput[];
  customer?: { phone: string; fullName?: string };
  discountCode?: string;
  /** A discount typed at the till (discounts.manage). */
  discountAmount?: number;
  paymentMethod?: PosPaymentMethod;
  /** Cash only: what the customer handed over. */
  cashReceivedAmount?: number;
  note?: string;
}

export interface PosLine {
  variantId: string;
  name: string;
  options: Record<string, string> | null;
  sku: string | null;
  quantity: number;
  unitPriceAmount: number;
  lineTotalAmount: number;
}

export interface PosPreview {
  currency: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  items: PosLine[];
}

export interface PosSale {
  orderId: string;
  orderNumber: string;
  createdAt: string;
  currency: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: PosPaymentMethod;
  cashReceivedAmount: number | null;
  changeAmount: number | null;
  location: { id: string; name: string };
  cashier: { id: string; name: string } | null;
  customer: { name: string; phone: string | null };
  items: PosLine[];
}

const base = (workspaceId: string) => `/workspaces/${workspaceId}/pos`;

export function posLocations(client: ApiClient, workspaceId: string): Promise<{ locations: PosLocation[] }> {
  return client.request<{ locations: PosLocation[] }>(`${base(workspaceId)}/locations`);
}

export function posProducts(
  client: ApiClient,
  workspaceId: string,
  opts: { locationId: string; q?: string; limit?: number },
  signal?: AbortSignal
): Promise<PosProductSearch> {
  const qs = new URLSearchParams({ locationId: opts.locationId });
  if (opts.q && opts.q.trim()) qs.set("q", opts.q.trim());
  if (opts.limit) qs.set("limit", String(opts.limit));
  return client.request<PosProductSearch>(`${base(workspaceId)}/products?${qs.toString()}`, { signal });
}

export function posPreview(client: ApiClient, workspaceId: string, body: PosSaleInput, signal?: AbortSignal): Promise<{ preview: PosPreview }> {
  return client.request<{ preview: PosPreview }>(`${base(workspaceId)}/sales/preview`, { method: "POST", body, signal });
}

/**
 * Rings up the sale. `idempotencyKey` is made once per sale attempt, so a retried
 * or double-tapped Charge replays the first answer instead of selling twice.
 */
export function posCreateSale(client: ApiClient, workspaceId: string, body: PosSaleInput, idempotencyKey: string): Promise<{ sale: PosSale }> {
  return client.request<{ sale: PosSale }>(`${base(workspaceId)}/sales`, {
    method: "POST",
    body,
    headers: { "Idempotency-Key": idempotencyKey },
  });
}

export function posGetSale(client: ApiClient, workspaceId: string, orderId: string): Promise<{ sale: PosSale }> {
  return client.request<{ sale: PosSale }>(`${base(workspaceId)}/sales/${orderId}`);
}
