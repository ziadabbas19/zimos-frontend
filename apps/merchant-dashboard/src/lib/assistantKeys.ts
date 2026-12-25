import type { ApiKeyDto } from "@store-builder/api-client";

/** A connected AI assistant is an API key marked `mcp` (backend modules/mcp/mcpAccess.js). */
export const isAssistantKey = (key: ApiKeyDto) => key.scopes.includes("mcp");
