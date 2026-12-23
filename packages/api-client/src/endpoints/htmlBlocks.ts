/**
 * HTML blocks (backend: src/modules/customCode/htmlBlocks.js, STORE_FEATURES
 * html_blocks): the merchant's own HTML and CSS behind an `html_block`
 * element. The page tree only names the block (`props.blockId`); the code is
 * read and saved here, and is live the moment it is saved.
 *
 * Staff routes: /workspaces/:workspaceId/html-blocks/:blockId (website.edit
 * to read, website.publish to save). Public: /store/:workspaceId/html-blocks/:blockId
 * (404 for a block with nothing in it).
 */
import type { ApiClient } from "../client";

export interface HtmlBlock {
  blockId: string;
  html: string;
  css: string;
  /** null: nobody has written this block yet. */
  updatedAt: string | null;
}

export type PublicHtmlBlock = Pick<HtmlBlock, "blockId" | "html" | "css">;

/** The most the server keeps of each. */
export const HTML_BLOCK_MAX_HTML = 100000;
export const HTML_BLOCK_MAX_CSS = 50000;

export async function getHtmlBlock(client: ApiClient, workspaceId: string, blockId: string): Promise<HtmlBlock> {
  const { block } = await client.request<{ block: HtmlBlock }>(`/workspaces/${workspaceId}/html-blocks/${encodeURIComponent(blockId)}`);
  return block;
}

export async function saveHtmlBlock(client: ApiClient, workspaceId: string, blockId: string, body: { html: string; css: string }): Promise<HtmlBlock> {
  const { block } = await client.request<{ block: HtmlBlock }>(`/workspaces/${workspaceId}/html-blocks/${encodeURIComponent(blockId)}`, { method: "PUT", body });
  return block;
}

/** Storefront: the block's code, for its sandboxed frame. */
export async function storeGetHtmlBlock(client: ApiClient, workspaceRef: string, blockId: string): Promise<PublicHtmlBlock> {
  const { block } = await client.request<{ block: PublicHtmlBlock }>(`/store/${workspaceRef}/html-blocks/${encodeURIComponent(blockId)}`, { auth: false });
  return block;
}
