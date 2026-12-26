/**
 * The app library (backend: src/modules/apps, STORE_FEATURES apps): what the
 * store is connected to, and the features of Zimos it removed from its menu.
 * Mounted at /workspaces/:workspaceId/apps; 404 FEATURE_UNAVAILABLE while the
 * API has it off. Reading is any member's, installing workspace.manage.
 *
 * Connections are made and removed on their own endpoints (couriers, payment
 * gateways, tracking pixels, webhooks …); here is only whether there is one.
 */
import type { ApiClient } from "../client";

export interface InstalledApps {
  /** The features this store removed. Everything else is installed. */
  removed: string[];
}

/** Working; switched off by the merchant; stopped by itself (a refused key, an address that only fails). */
export type AppConnectionState = "connected" | "paused" | "attention";

export interface AppConnections {
  /** By kind and code: "courier:bosta", "pixel:meta". An app not named has no connection, or this member may not see it. */
  connections: Record<string, AppConnectionState>;
  /** The couriers this server offers the store; null for a member who may not manage them. */
  couriers: { code: string; name: string }[] | null;
  gateways: { code: string; name: string }[] | null;
}

const base = (workspaceId: string) => `/workspaces/${workspaceId}/apps`;

export async function appsInstalled(client: ApiClient, workspaceId: string): Promise<InstalledApps> {
  const { apps } = await client.request<{ apps: InstalledApps }>(base(workspaceId));
  return apps;
}

export async function appsConnections(client: ApiClient, workspaceId: string): Promise<AppConnections> {
  return client.request<AppConnections>(`${base(workspaceId)}/connections`);
}

/** Adds or removes a feature. `stopped`: it was running by a switch of its own, and that went off with it. */
export async function appsSetInstalled(client: ApiClient, workspaceId: string, appId: string, installed: boolean): Promise<{ apps: InstalledApps; stopped: boolean }> {
  return client.request<{ apps: InstalledApps; stopped: boolean }>(`${base(workspaceId)}/${appId}`, { method: "PUT", body: { installed } });
}
