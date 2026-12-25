import type { ApiClient } from "../client";
import type { Website } from "../types";

/**
 * Kept copies of the store (backend modules/pages/siteCopies.js, STORE_FEATURES
 * store_copies). A copy is a website of its own, so it is opened, edited,
 * published and deleted like any other; these two are all it adds.
 */

/** Keeps the site as it is being edited, pages and look, as a new draft named `name`. */
export async function websiteCopyCreate(client: ApiClient, workspaceId: string, websiteId: string, name: string): Promise<Website> {
  const { website } = await client.request<{ website: Website }>(`/workspaces/${workspaceId}/websites/${websiteId}/copies`, {
    method: "POST",
    body: { name },
  });
  return website;
}

/** What the merchant calls the copy: the dashboard's word for it, never shown to a shopper. */
export async function websiteCopyRename(client: ApiClient, workspaceId: string, websiteId: string, copyName: string): Promise<Website> {
  const { website } = await client.request<{ website: Website }>(`/workspaces/${workspaceId}/websites/${websiteId}`, {
    method: "PATCH",
    body: { copyName },
  });
  return website;
}
