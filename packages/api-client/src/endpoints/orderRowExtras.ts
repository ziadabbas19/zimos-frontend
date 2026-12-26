/**
 * What a page of the orders list adds to its rows, each in one request for
 * the page (at most 100 orders):
 *
 *  - how likely each order is to be delivered (backend:
 *    src/modules/risk/deliveryOdds.js, STORE_FEATURES delivery_odds): the
 *    record of the order's phone on every store, as counts only, and in the
 *    orders kept from before Zimos. The order itself is not counted;
 *  - the picture of each product ordered (src/modules/orders/orderPictures.js).
 */
import type { ApiClient } from "../client";

export type DeliveryOddsLevel = "high" | "mid" | "low";

export interface DeliveryOdds {
  /** 0–100. */
  pct: number;
  level: DeliveryOddsLevel;
  /** No closed order on this phone: the percentage is the area's. */
  isNew: boolean;
  ok: number;
  returned: number;
  cancelled: number;
  closed: number;
  /** The store's delivery rate where the order goes, mixed in. */
  areaPct: number;
}

/** Orders that have none (no phone) are left out. */
export async function getDeliveryOdds(client: ApiClient, workspaceId: string, orderIds: readonly string[]): Promise<Record<string, DeliveryOdds>> {
  if (!orderIds.length) return {};
  const { odds } = await client.request<{ odds: Record<string, DeliveryOdds> }>(
    `/workspaces/${workspaceId}/orders/delivery-odds?ids=${orderIds.slice(0, 100).join(",")}`
  );
  return odds;
}

/** { [productId]: url } for the products on these orders that have a picture. */
export async function getOrderPictures(client: ApiClient, workspaceId: string, orderIds: readonly string[]): Promise<Record<string, string>> {
  if (!orderIds.length) return {};
  const { pictures } = await client.request<{ pictures: Record<string, string> }>(
    `/workspaces/${workspaceId}/orders/pictures?ids=${orderIds.slice(0, 100).join(",")}`
  );
  return pictures;
}
