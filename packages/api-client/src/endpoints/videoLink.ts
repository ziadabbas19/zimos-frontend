import type { ApiClient } from "../client";
import type { VideoProvider } from "../videoEmbed";

/**
 * Where a share link from a phone app leads (backend modules/pages/videoLinks.js):
 * the address of the video's player, as videoEmbed.ts reads it. Throws 422
 * VIDEO_LINK_UNREADABLE when it leads to no video (private, deleted, or the
 * host asks to sign in first).
 */
export async function videoLinkFollow(client: ApiClient, workspaceId: string, url: string): Promise<{ provider: VideoProvider; url: string }> {
  return (await client.request<{ video: { provider: VideoProvider; url: string } }>(`/workspaces/${workspaceId}/video-link?url=${encodeURIComponent(url)}`)).video;
}

/** `product.media[].mimeType` of a pasted video: `url` is its player's address, `posterUrl` its cover. */
export const VIDEO_EMBED_MIME = "video/embed";
