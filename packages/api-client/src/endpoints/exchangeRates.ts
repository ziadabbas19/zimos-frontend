/**
 * The store's own exchange rates (backend: currencies/exchangeRates.js),
 * mounted at /workspaces/:workspaceId/exchange-rates while STORE_FEATURES names
 * report_currencies. Reading needs analytics.view or workspace.manage; writing
 * and removing need workspace.manage.
 *
 * A rate is how many units of the store's currency (`base`) one unit of
 * `currency` is worth, as the merchant wrote it: nothing fetches one.
 */
import type { ApiClient } from "../client";

export interface ExchangeRate {
  /** ISO 4217, never the store's own. */
  currency: string;
  rate: number;
  /** When it was last written (ISO). */
  setAt: string;
  setBy: { id: string; name: string } | null;
}

export interface ExchangeRates {
  /** The store's currency, the one every report answers in. */
  base: string;
  rates: ExchangeRate[];
}

const base = (workspaceId: string) => `/workspaces/${workspaceId}/exchange-rates`;

export async function exchangeRatesList(client: ApiClient, workspaceId: string): Promise<ExchangeRates> {
  return client.request<ExchangeRates>(base(workspaceId));
}

/** Writes over the currency's rate, or adds it. */
export async function exchangeRateSet(client: ApiClient, workspaceId: string, currency: string, rate: number): Promise<ExchangeRate> {
  const { rate: saved } = await client.request<{ rate: ExchangeRate }>(`${base(workspaceId)}/${encodeURIComponent(currency)}`, { method: "PUT", body: { rate } });
  return saved;
}

export async function exchangeRateRemove(client: ApiClient, workspaceId: string, currency: string): Promise<void> {
  await client.request(`${base(workspaceId)}/${encodeURIComponent(currency)}`, { method: "DELETE" });
}
