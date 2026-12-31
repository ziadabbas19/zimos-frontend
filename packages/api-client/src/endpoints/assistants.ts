/**
 * AI assistants connected to a store (backend: src/modules/mcp, MCP_ENABLED):
 * Claude, ChatGPT and the like over the Model Context Protocol. A connected
 * assistant IS an API key carrying the `mcp` scope, so listing and revoking
 * one is developersListApiKeys / developersRevokeApiKey.
 *
 * Mounted at /workspaces/:workspaceId/mcp (api_keys.manage). Codes:
 * ASSISTANT_LIMIT (409), NOT_FOUND (404, the assistant was disconnected), PLAN_FEATURE_REQUIRED (403), FEATURE_UNAVAILABLE (404).
 */
import type { ApiClient } from "../client";
import type { ApiKeyDto, ApiKeyScope } from "./developers";

export interface AssistantServer {
  /** The one address an assistant is given. */
  url: string;
  /** Every scope an assistant can be given. */
  scopes: ApiKeyScope[];
}

export interface AssistantClient {
  /** What the assistant calls itself. Nobody checked it: show `returnsTo` beside it. */
  name: string;
  /** The site the merchant is sent back to. */
  returnsTo: string;
  /** It is a program on this device, not a site. */
  local: boolean;
}

export interface AssistantAllowPayload {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  state?: string;
  scopes: ApiKeyScope[];
}

const base = (workspaceId: string) => `/workspaces/${workspaceId}/mcp`;

export async function assistantsServer(client: ApiClient, workspaceId: string): Promise<AssistantServer> {
  return client.request<AssistantServer>(base(workspaceId));
}

export async function assistantsDescribeClient(
  client: ApiClient,
  workspaceId: string,
  ask: { clientId: string; redirectUri: string }
): Promise<AssistantClient> {
  const query = new URLSearchParams(ask).toString();
  return (await client.request<{ client: AssistantClient }>(`${base(workspaceId)}/client?${query}`)).client;
}

/** The merchant pressed Allow: where to send the browser next. */
export async function assistantsAllow(client: ApiClient, workspaceId: string, payload: AssistantAllowPayload): Promise<{ redirectTo: string }> {
  return client.request<{ redirectTo: string }>(`${base(workspaceId)}/allow`, { method: "POST", body: payload });
}

/** Replaces what a connected assistant may do. Its key stays the same, so it stays connected. */
export async function assistantsSetAccess(client: ApiClient, workspaceId: string, keyId: string, scopes: ApiKeyScope[]): Promise<ApiKeyDto> {
  return (await client.request<{ apiKey: ApiKeyDto }>(`${base(workspaceId)}/assistants/${keyId}`, { method: "PATCH", body: { scopes } })).apiKey;
}
