import { cache } from "react";
import type { Metadata } from "next";
import type { StorefrontPageResult } from "@store-builder/api-client";
import { createServerStorefrontApiClient } from "./serverApiClient";
import { getDictionary } from "./i18n";
import { getStoreLocale } from "./storeLocale";
import { getStoreMeta, isStoreUnavailable } from "./storeMeta";
import { readStoreWords, withStoreWords } from "./storeWords";
import { readXsStorePages } from "./xsStorePages";

/** Deduped so a page's generateMetadata and its body share one API call. */
export const getPublishedPage = cache(async (workspaceId: string, pagePath: string): Promise<StorefrontPageResult> => {
  const client = await createServerStorefrontApiClient();
  try {
    return await client.getStorefrontPage(workspaceId, pagePath);
  } catch (err) {
    // The store layout draws the unavailable page; nothing to render here.
    if (isStoreUnavailable(err)) return { kind: "notFound" };
    throw err;
  }
});

/** A search field as the merchant saved it (`title`, `description`…); undefined when left empty. */
export function seoText(seo: unknown, key: string): string | undefined {
  const value = seo && typeof seo === "object" ? (seo as Record<string, unknown>)[key] : undefined;
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/**
 * The tab's and Google's title. One the merchant wrote for search engines is
 * said word for word; a plain name ("About us") goes through the store's title
 * template, which adds the store's name to it.
 */
export function pageTitle(written: string | undefined, name: string): Metadata["title"] {
  return written ? { absolute: written } : name;
}

/** The cart's and checkout's title, in the words the page itself shows over it; the store's name follows (the layout's template). */
export async function storePageMetadata(workspaceId: string, page: "cart" | "checkout"): Promise<Metadata> {
  const store = await getStoreMeta(workspaceId).catch(() => null);
  if (!store) return {};
  const locale = await getStoreLocale(store);
  const t = withStoreWords(getDictionary(locale), readStoreWords(store.themeSettings, locale));
  const title = readXsStorePages(store.themeSettings)?.titles[page] ?? t[page].title;
  return { title, openGraph: { type: "website", siteName: store.name, title, url: `/${page}` } };
}

type Tree = Extract<StorefrontPageResult, { kind: "page" }>["data"]["page"]["tree"];

/** Whether something on the page is drawn as its <h1>: a heading of level 1, or an opening band that writes one. */
export function hasMainHeading(tree: Tree | null | undefined): boolean {
  const elements = (tree?.sections ?? []).flatMap((s) => (s.rows ?? []).flatMap((r) => (r.columns ?? []).flatMap((c) => c.elements ?? [])));
  return elements.some(({ type, props }) => {
    const own = (props ?? {}) as Record<string, unknown>;
    if (type === "heading") return Number(own.level) === 1 && Boolean(seoText(own, "text"));
    if (type === "xs_hero") return Boolean(seoText(own, "heading"));
    return type === "shader_hero" && Boolean(seoText(own, "title"));
  });
}
