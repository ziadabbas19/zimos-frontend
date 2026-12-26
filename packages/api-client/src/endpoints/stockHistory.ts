import type { ApiClient } from "../client";

/**
 * A product's stock history (backend inventory/stockHistory.js, STORE_FEATURES
 * stock_history): every change to its variants' stock, newest first.
 *
 *   GET /workspaces/:workspaceId/inventory/products/:productId/history?offset=&limit=
 *     → { movements, nextOffset }   (nextOffset null on the last page)
 */
export type StockMovementType = "restock" | "adjustment" | "reserve" | "release" | "commit" | "return_restock";

export interface StockMovement {
  id: string;
  type: StockMovementType;
  /** Units that came in (+) or went out (−) of the stock on hand. */
  quantityDelta: number;
  /** Units set aside for an order (+) or let go of (−). */
  reservedDelta: number;
  reason: string | null;
  referenceType: string | null;
  createdAt: string;
  variantId: string;
  optionValues: Record<string, string> | null;
  sku: string | null;
  /** The store's order the movement was for, when it was for one. */
  orderId: string | null;
  orderNumber: string | null;
  actorName: string | null;
}

export interface StockHistoryPage {
  movements: StockMovement[];
  nextOffset: number | null;
}

export function getStockHistory(client: ApiClient, workspaceId: string, productId: string, offset = 0, limit = 50) {
  return client.request<StockHistoryPage>(`/workspaces/${workspaceId}/inventory/products/${productId}/history?offset=${offset}&limit=${limit}`);
}
