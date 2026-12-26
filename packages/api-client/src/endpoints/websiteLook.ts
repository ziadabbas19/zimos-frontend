import type { ApiClient } from "../client";
import type { Website } from "../types";

/** What the editor would save to the workspace for a store look. */
export interface WebsiteLookPart {
  logoUrl: string | null;
  themeSettings: Record<string, unknown>;
}

/** The store look still being edited, and what was live when it was started. */
export interface WebsiteLookDraft {
  look: WebsiteLookPart;
  base: WebsiteLookPart;
}

/**
 * Keeps the look being edited with the site, or empties it (null). Shoppers never see it.
 * `over`: the version it was made over, 409 LOOK_DRAFT_CHANGED when a newer one is stored.
 */
export async function websiteLookDraftSave(
  client: ApiClient,
  workspaceId: string,
  websiteId: string,
  lookDraft: WebsiteLookDraft | null,
  over?: string
): Promise<Website> {
  const { website } = await client.request<{ website: Website }>(`/workspaces/${workspaceId}/websites/${websiteId}`, {
    method: "PATCH",
    body: { lookDraft, ...(over ? { lookDraftVersion: over } : {}) },
  });
  return website;
}
