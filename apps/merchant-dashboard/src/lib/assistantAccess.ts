import type { ApiKeyScope } from "@store-builder/api-client";

/**
 * What a connected AI assistant may reach, as the merchant chooses it: a level
 * for each part of the store. The levels become the scopes on its key (backend
 * modules/mcp/mcpAccess.js), and the scopes are read back as levels.
 */

export type AccessArea = "products" | "design" | "analytics" | "profit" | "orders" | "discounts" | "shipping" | "reviews";
/** For `design`, read means editing drafts and write means publishing them too. */
export type AccessLevel = "none" | "read" | "write";
export type AssistantAccess = Record<AccessArea, AccessLevel>;

const SCOPES: Record<AccessArea, { read: ApiKeyScope[]; write?: ApiKeyScope[] }> = {
  products: { read: ["products:read", "categories:read"], write: ["products:create", "products:update", "categories:create"] },
  design: { read: ["store:edit"], write: ["store:publish"] },
  analytics: { read: ["analytics:read"] },
  profit: { read: ["profit:read"] },
  orders: { read: ["orders:read"] },
  discounts: { read: ["discounts:read"], write: ["discounts:write"] },
  shipping: { read: ["shipping_areas:read"], write: ["shipping_areas:write"] },
  reviews: { read: ["reviews:read"], write: ["reviews:write"] },
};
export const ACCESS_AREAS = Object.keys(SCOPES) as AccessArea[];

const access = (levelFor: (area: AccessArea) => AccessLevel) => Object.fromEntries(ACCESS_AREAS.map((area) => [area, levelFor(area)])) as AssistantAccess;

/** What a new connection starts with: publishing and profit are off. */
export const FIRST_ACCESS = access((area) => (area === "products" ? "write" : area === "profit" ? "none" : "read"));
/** Pages are left out: their lowest level already edits drafts. */
export const READ_ONLY_ACCESS = access((area) => (area === "design" ? "none" : "read"));

/** The levels the server has tools for. An older server may lack some. */
export function levelsOf(area: AccessArea, offered: readonly ApiKeyScope[]): AccessLevel[] {
  const { read, write } = SCOPES[area];
  const has = (scopes?: ApiKeyScope[]) => scopes?.every((scope) => offered.includes(scope));
  return ["none", ...(has(read) ? (["read", ...(has(write) ? ["write" as const] : [])] as const) : [])];
}

export const fullAccess = (offered: readonly ApiKeyScope[]) => access((area) => levelsOf(area, offered).at(-1) ?? "none");

/** The scopes for these levels, limited to those the server knows. */
export function scopesOf(value: AssistantAccess, offered: readonly ApiKeyScope[]): ApiKeyScope[] {
  return ACCESS_AREAS.flatMap((area) => {
    const { read, write = [] } = SCOPES[area];
    return value[area] === "none" ? [] : value[area] === "write" ? [...read, ...write] : read;
  }).filter((scope) => offered.includes(scope));
}

/** The levels a key's scopes add up to. Any scope of a part counts as reading it. */
export function accessOf(scopes: readonly ApiKeyScope[]): AssistantAccess {
  return access((area) => {
    const { read, write } = SCOPES[area];
    if (write?.every((scope) => scopes.includes(scope))) return "write";
    return [...read, ...(write ?? [])].some((scope) => scopes.includes(scope)) ? "read" : "none";
  });
}
