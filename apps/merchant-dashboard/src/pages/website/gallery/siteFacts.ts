import type { PageTree, Website, WebsiteDetail } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { orderPages } from "../editor/pageAddress";

/** A page as shoppers have it: as it was last published, with edits waiting, or not there yet. */
export type SitePageState = "published" | "changes" | "draft";

export interface SitePageRow {
  id: string;
  title: string;
  path: string;
  home: boolean;
  state: SitePageState;
}

/**
 * What the website page says about a site beyond its list row — how many
 * pages it has, whether its draft has moved on since the last publish, and
 * the home page to draw as its thumbnail.
 *
 * There is no flag for "changed since publish" on the list (see
 * Store editor), so it is worked out here from the
 * one call the editor itself opens with: publishing copies each page's draft
 * onto `publishedData` as it is, so a page whose two trees differ has edits
 * that shoppers do not see yet. Only the small answer is kept, never the trees
 * of every page.
 */
export interface SiteFacts {
  pageCount: number;
  /** The pages in the menus' order, home first: what the page list needs of each, and no trees. */
  pages: SitePageRow[];
  /** When the site or one of its pages was last saved. */
  editedAt: string | null;
  /** Pages whose draft is not what was last published (a page never published counts). */
  changedPages: number;
  /** The store look was changed in the editor and goes live with the next publish. */
  lookWaits: boolean;
  /** The home page as it is being edited, else as published; null when it has nothing to draw. */
  home: PageTree | null;
}

/**
 * The store's website: the one shoppers are served, or the first while none
 * is live. With several published it is the last one touched, as the server
 * picks it (Backend pagesService.getPublishedPageForStore) — keep them in step.
 */
export function currentSiteOf(sites: ReadonlyArray<Website>): Website | null {
  const live = sites.filter((site) => site.status === "published" && site.publishedRevisionId);
  const latest = live.reduce<Website | null>((best, site) => (!best || Date.parse(site.updatedAt) > Date.parse(best.updatedAt) ? site : best), null);
  return latest ?? sites.find((site) => site.status === "published") ?? sites[0] ?? null;
}

function sameTree(a: PageTree | null, b: PageTree | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

function drawable(tree: PageTree | null | undefined): PageTree | null {
  if (!tree || typeof tree !== "object" || !Array.isArray(tree.sections) || tree.sections.length === 0) return null;
  return tree;
}

export function siteFactsOf(detail: Pick<WebsiteDetail, "pages"> & { website?: Website }): SiteFacts {
  const pages = detail.pages ?? [];
  const rows = orderPages(pages).map((page): SitePageRow => ({
    id: page.id,
    title: page.title,
    path: page.path,
    home: page.pageType === "home" || page.path === "/",
    state: !page.publishedData ? "draft" : sameTree(page.draftData, page.publishedData) ? "published" : "changes",
  }));
  const saves = [detail.website?.updatedAt, ...pages.map((page) => page.updatedAt)].filter((at): at is string => Boolean(at));
  const home = pages.find((page) => page.pageType === "home" || page.path === "/") ?? pages[0];
  return {
    pageCount: pages.length,
    pages: rows,
    editedAt: saves.reduce<string | null>((last, at) => (!last || Date.parse(at) > Date.parse(last) ? at : last), null),
    changedPages: rows.filter((row) => row.state !== "published").length,
    lookWaits: Boolean(detail.website?.lookDraft),
    home: drawable(home?.draftData) ?? drawable(home?.publishedData),
  };
}

export async function loadSiteFacts(workspaceId: string, websiteId: string): Promise<SiteFacts> {
  return siteFactsOf(await apiClient.getWebsite(workspaceId, websiteId));
}

/** `status` plus "published, with edits waiting": the four words the status chip can say. */
export type SiteState = Website["status"] | "changes";

export function siteStateOf(site: Pick<Website, "status">, facts: SiteFacts | null): SiteState {
  if (site.status === "published" && facts && (facts.changedPages > 0 || facts.lookWaits)) return "changes";
  return site.status;
}
