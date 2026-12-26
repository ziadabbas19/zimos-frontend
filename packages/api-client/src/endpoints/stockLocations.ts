/**
 * Stock locations and transfers between them (backend stockLocations/, STORE_FEATURES
 * stock_locations; 404 FEATURE_UNAVAILABLE while off). Reads need inventory.view,
 * changes inventory.manage.
 *
 * A variant's stockOnHand stays the store's total. Locations split it: the default
 * location (made on first use) holds what is not placed elsewhere,
 *   default = stockOnHand − units at the other locations − units in transit,
 * and online orders draw from it. Only its free part (default − reservedStock) may
 * leave it, so no location takes a unit an order holds.
 *
 *   GET    /workspaces/:ws/stock-locations?archived=true      → { locations, inTransit }
 *   POST   /workspaces/:ws/stock-locations { name, address? } → 201 { location }
 *   PATCH  /workspaces/:ws/stock-locations/:id { name?, address? } → { location }
 *   POST   /workspaces/:ws/stock-locations/:id/archive        → { location } (empty only)
 *   GET    /workspaces/:ws/stock-locations/:id/stock?q&limit&offset → { location, items, total }
 *   PUT    /workspaces/:ws/stock-locations/:id/stock/:variantId { quantity } → the move
 *   GET    /workspaces/:ws/stock-locations/products/:productId → variants × locations
 *
 *   GET    /workspaces/:ws/stock-transfers?status&limit&before → { transfers, nextBefore }
 *   POST   /workspaces/:ws/stock-transfers                      → 201 { transfer } (a draft)
 *   GET    /workspaces/:ws/stock-transfers/:id                  → { transfer } with items
 *   PATCH  /workspaces/:ws/stock-transfers/:id                  → a draft changed
 *   POST   /workspaces/:ws/stock-transfers/:id/send | receive | cancel
 *
 * Refusals (409): LOCATION_NAME_TAKEN, LOCATION_NOT_EMPTY { units, openTransfers },
 * LOCATION_IS_DEFAULT, LOCATION_ARCHIVED, DEFAULT_LOCATION_SHORT { variantId, needed, free },
 * INSUFFICIENT_STOCK_AT_LOCATION [{ variantId, requested, free }], TRANSFER_NOT_DRAFT,
 * TRANSFER_NOT_IN_TRANSIT.
 */
import type { ApiClient } from "../client";

export interface StockLocation {
  id: string;
  name: string;
  address: string | null;
  isDefault: boolean;
  archivedAt: string | null;
  /** Units there now; for the default, the remainder of the store's total. */
  units: number;
  createdAt: string;
}

export interface StockLocationList {
  locations: StockLocation[];
  /** Units sent and not yet received, across the store. */
  inTransit: number;
}

export interface StockLocationLine {
  variantId: string;
  productId: string;
  productName: string;
  sku: string | null;
  optionValues: Record<string, string> | null;
  imageUrl: string | null;
  quantity: number;
  /** What may leave now: at the default, its units less what orders hold. */
  free: number;
}

export interface StockLocationStock {
  location: StockLocation;
  items: StockLocationLine[];
  total: number;
}

export interface StockLocationMove {
  variantId: string;
  locationId: string;
  quantity: number;
  defaultQuantity: number;
}

export interface ProductLocationStock {
  locations: { id: string; name: string; isDefault: boolean }[];
  variants: {
    variantId: string;
    sku: string | null;
    optionValues: Record<string, string> | null;
    stockOnHand: number;
    reservedStock: number;
    inTransit: number;
    /** Units per location id, the default's remainder included. */
    quantities: Record<string, number>;
  }[];
}

export type StockTransferStatus = "draft" | "in_transit" | "received" | "cancelled";

export interface StockTransferPlace {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface StockTransferPerson {
  id: string;
  name: string;
}

export interface StockTransfer {
  id: string;
  number: number;
  status: StockTransferStatus;
  from: StockTransferPlace;
  to: StockTransferPlace;
  note: string | null;
  lines: number;
  units: { sent: number; received: number; lost: number };
  createdAt: string;
  sentAt: string | null;
  receivedAt: string | null;
  cancelledAt: string | null;
  createdBy: StockTransferPerson | null;
  sentBy: StockTransferPerson | null;
  receivedBy: StockTransferPerson | null;
}

export interface StockTransferItem {
  id: string;
  /** Null once the variant was deleted; its name and options stay as they were. */
  variantId: string | null;
  productId: string | null;
  productName: string;
  sku: string | null;
  optionValues: Record<string, string> | null;
  quantity: number;
  quantityReceived: number | null;
  lost: number | null;
  /** A draft only: what the source can give now. */
  freeAtSource: number | null;
}

export interface StockTransferDetail extends StockTransfer {
  items: StockTransferItem[];
}

export interface StockTransferPayload {
  fromLocationId: string;
  toLocationId: string;
  note?: string | null;
  items: { variantId: string; quantity: number }[];
}

export interface StockTransferListQuery {
  status?: StockTransferStatus;
  limit?: number;
  before?: string;
}

const locations = (workspaceId: string) => `/workspaces/${workspaceId}/stock-locations`;
const transfers = (workspaceId: string) => `/workspaces/${workspaceId}/stock-transfers`;

function query(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== "") qs.set(key, String(value));
  const s = qs.toString();
  return s ? `?${s}` : "";
}

// ------------------------------------------------------------- locations --

export function stockLocationsList(client: ApiClient, workspaceId: string, opts: { archived?: boolean } = {}): Promise<StockLocationList> {
  return client.request<StockLocationList>(`${locations(workspaceId)}${query({ archived: opts.archived ? true : undefined })}`);
}

export function stockLocationCreate(client: ApiClient, workspaceId: string, body: { name: string; address?: string | null }): Promise<{ location: StockLocation }> {
  return client.request<{ location: StockLocation }>(locations(workspaceId), { method: "POST", body });
}

export function stockLocationUpdate(
  client: ApiClient,
  workspaceId: string,
  locationId: string,
  body: { name?: string; address?: string | null }
): Promise<{ location: StockLocation }> {
  return client.request<{ location: StockLocation }>(`${locations(workspaceId)}/${locationId}`, { method: "PATCH", body });
}

export function stockLocationArchive(client: ApiClient, workspaceId: string, locationId: string): Promise<{ location: StockLocation }> {
  return client.request<{ location: StockLocation }>(`${locations(workspaceId)}/${locationId}/archive`, { method: "POST" });
}

export function stockLocationStock(
  client: ApiClient,
  workspaceId: string,
  locationId: string,
  opts: { q?: string; limit?: number; offset?: number } = {}
): Promise<StockLocationStock> {
  return client.request<StockLocationStock>(
    `${locations(workspaceId)}/${locationId}/stock${query({ q: opts.q?.trim(), limit: opts.limit, offset: opts.offset })}`
  );
}

/** Sets the units at a location; the difference moves from or to the default. */
export function stockLocationSetQuantity(
  client: ApiClient,
  workspaceId: string,
  locationId: string,
  variantId: string,
  quantity: number
): Promise<StockLocationMove> {
  return client.request<StockLocationMove>(`${locations(workspaceId)}/${locationId}/stock/${variantId}`, { method: "PUT", body: { quantity } });
}

export function stockLocationsForProduct(client: ApiClient, workspaceId: string, productId: string): Promise<ProductLocationStock> {
  return client.request<ProductLocationStock>(`${locations(workspaceId)}/products/${productId}`);
}

// ------------------------------------------------------------- transfers --

export function stockTransfersList(
  client: ApiClient,
  workspaceId: string,
  opts: StockTransferListQuery = {}
): Promise<{ transfers: StockTransfer[]; nextBefore: string | null }> {
  return client.request<{ transfers: StockTransfer[]; nextBefore: string | null }>(
    `${transfers(workspaceId)}${query({ status: opts.status, limit: opts.limit, before: opts.before })}`
  );
}

export function stockTransferGet(client: ApiClient, workspaceId: string, transferId: string): Promise<{ transfer: StockTransferDetail }> {
  return client.request<{ transfer: StockTransferDetail }>(`${transfers(workspaceId)}/${transferId}`);
}

export function stockTransferCreate(client: ApiClient, workspaceId: string, body: StockTransferPayload): Promise<{ transfer: StockTransferDetail }> {
  return client.request<{ transfer: StockTransferDetail }>(transfers(workspaceId), { method: "POST", body });
}

/** A draft only; `items` replaces its lines. */
export function stockTransferUpdate(
  client: ApiClient,
  workspaceId: string,
  transferId: string,
  body: Partial<StockTransferPayload>
): Promise<{ transfer: StockTransferDetail }> {
  return client.request<{ transfer: StockTransferDetail }>(`${transfers(workspaceId)}/${transferId}`, { method: "PATCH", body });
}

/** Takes the units out of the source; nothing is reserved. */
export function stockTransferSend(client: ApiClient, workspaceId: string, transferId: string): Promise<{ transfer: StockTransferDetail }> {
  return client.request<{ transfer: StockTransferDetail }>(`${transfers(workspaceId)}/${transferId}/send`, { method: "POST" });
}

/** A line left out arrived in full; what was sent and not received is lost. */
export function stockTransferReceive(
  client: ApiClient,
  workspaceId: string,
  transferId: string,
  items?: { itemId: string; quantityReceived: number }[]
): Promise<{ transfer: StockTransferDetail }> {
  return client.request<{ transfer: StockTransferDetail }>(`${transfers(workspaceId)}/${transferId}/receive`, {
    method: "POST",
    body: items ? { items } : {},
  });
}

export function stockTransferCancel(client: ApiClient, workspaceId: string, transferId: string): Promise<{ transfer: StockTransferDetail }> {
  return client.request<{ transfer: StockTransferDetail }>(`${transfers(workspaceId)}/${transferId}/cancel`, { method: "POST" });
}
