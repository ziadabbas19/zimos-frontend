/**
 * HTML blocks (backend: src/modules/customCode/htmlBlocks.js, STORE_FEATURES
 * html_blocks): the merchant's own HTML and CSS behind an `html_block`
 * element. The page tree only names the block (`props.blockId`); the code is
 * read and saved here as a draft, and goes live when the website or funnel
 * is published (the published page names its version, `props.version`).
 *
 * Staff routes: /workspaces/:workspaceId/html-blocks/:blockId (website.edit
 * or funnels.manage). Public: /store/:workspaceId/html-blocks/:blockId
 * (404 for a block with nothing in it).
 */
import type { ApiClient } from "../client";

export interface HtmlBlock {
  blockId: string;
  html: string;
  css: string;
  /** null: nobody has written this block yet. */
  updatedAt: string | null;
  /** Whether this is the code shoppers see (published, and not edited since). */
  live: boolean;
  /** Which code this is; a save sends back the one it was made over. Absent from an API that does not check. */
  version?: string;
}

export type PublicHtmlBlock = Pick<HtmlBlock, "blockId" | "html" | "css">;

/** The most the server keeps of each. */
export const HTML_BLOCK_MAX_HTML = 100000;
export const HTML_BLOCK_MAX_CSS = 50000;

/** `copyOf`: the block a copied element came from, read while the copy has no code of its own yet. */
export async function getHtmlBlock(client: ApiClient, workspaceId: string, blockId: string, copyOf?: string): Promise<HtmlBlock> {
  const from = copyOf ? `?from=${encodeURIComponent(copyOf)}` : "";
  const { block } = await client.request<{ block: HtmlBlock }>(`/workspaces/${workspaceId}/html-blocks/${encodeURIComponent(blockId)}${from}`);
  return block;
}

/** `version`: the one the code was made over, 409 HTML_BLOCK_CHANGED when a newer one is stored. */
export async function saveHtmlBlock(client: ApiClient, workspaceId: string, blockId: string, body: { html: string; css: string; version?: string }): Promise<HtmlBlock> {
  const { block } = await client.request<{ block: HtmlBlock }>(`/workspaces/${workspaceId}/html-blocks/${encodeURIComponent(blockId)}`, { method: "PUT", body });
  return block;
}

/**
 * Storefront: the block's code, for its sandboxed frame. `version`: the one a
 * published page names; `draft`: the code being edited, for the editor's
 * preview only (it needs the staff preview header), with `copyOf` as above.
 */
export async function storeGetHtmlBlock(
  client: ApiClient,
  workspaceRef: string,
  blockId: string,
  which: { version?: string; draft?: boolean; copyOf?: string } = {}
): Promise<PublicHtmlBlock> {
  const query = new URLSearchParams();
  if (which.draft) {
    query.set("draft", "1");
    if (which.copyOf) query.set("from", which.copyOf);
  } else if (which.version) {
    query.set("v", which.version);
  }
  const qs = query.toString();
  const { block } = await client.request<{ block: PublicHtmlBlock }>(`/store/${workspaceRef}/html-blocks/${encodeURIComponent(blockId)}${qs ? `?${qs}` : ""}`, { auth: false });
  return block;
}
