import type { CollectionSummary, WebsitePage } from "@store-builder/api-client";
import { normalizeTree, sectionElements } from "../blocks";
import { isSectionHidden } from "../LayerList";
import { sectionHidden } from "../canvasTools";
import { RESERVED_PAGE_WORDS } from "../pageAddress";
import { emptyCollections } from "../storePlaces";
import { collectionOf } from "../storeShell";
import type { StoreLook } from "../storeLook";
import { readFeatures, readZones } from "../xsShellLayout";

/**
 * What a shopper would trip over, read off the draft before it is published:
 * links that lead nowhere or to an empty collection, a template's sample
 * words and pictures, a WhatsApp button without a number, and an offer the
 * announcement bar promises that nothing gives. None of it stops the publish
 * (the server's own refusals are treeTools.localPublishProblems): the sheet
 * says it and the merchant decides. Hidden sections are left out, and what
 * could not be read (no collections, no offers) is not guessed at.
 */

export type WarningKind = "broken-link" | "empty-collection" | "missing-collection" | "sample-text" | "template-pictures" | "whatsapp" | "free-shipping" | "discount";

/** Where on the page a warning is, so the sheet can open it: the element, and the entry of its list ("items.2"). */
export interface WarningPlace {
  sectionId: string;
  elementId: string;
  item?: string;
}

export interface PublishWarning {
  kind: WarningKind;
  /** The first place it was found on `page`. */
  place?: WarningPlace;
  /** With no page: which part of the store it is in. */
  part?: "header" | "footer" | "announcement";
  /** Where it is; null for the header, the footer and the announcement bar. */
  page: WebsitePage | null;
  /** The links, the collections or the words, each once. */
  details: string[];
  count: number;
}

/** What the store really gives now; null = could not be read. */
export interface RunningOffers {
  freeShipping: boolean | null;
  discount: boolean | null;
}

/** "Write your phone number here", "اكتب عنوان متجرك هنا": words a template asks the merchant to replace. */
const SAMPLE = /\bWrite (?:here\b|your [^.\n]{1,40} here\b)|(?:^|[^\u0621-\u064A])اكتبي? (?:هنا|[^.،\n]{1,40} هنا)(?![\u0621-\u064A])/i;
const TEMPLATE_PICTURE = /^\/(?:xs\/\d\d|template-art)\//;
const PROMISES_FREE_SHIPPING = /free (?:shipping|delivery)|(?:شحن|توصيل)\S* مجان/i;
const PROMISES_DISCOUNT = /\d\s*[%٪]|[%٪]\s*\d|خصم|\b(?:discount|sale)\b|\boff\b/i;

function whatsappWithoutNumber(href: string): boolean {
  const match = /^(?:https?:\/\/)?(?:wa\.me|(?:api\.|www\.)?whatsapp\.com\/send)(.*)$/i.exec(href);
  // A message link (wa.me/message/CODE) has no number to miss.
  return Boolean(match) && !/\d{6,}|message\/\w/i.test(match?.[1] ?? "");
}

export function publishWarnings({
  pages,
  look,
  collections,
  offers,
}: {
  pages: WebsitePage[];
  look: StoreLook | null;
  collections: CollectionSummary[] | null;
  offers: RunningOffers | null;
}): PublishWarning[] {
  const found = new Map<string, PublishWarning>();
  // Where the walk is now: every warning is found while reading one place.
  let place: WarningPlace | undefined;
  let part: PublishWarning["part"];
  const add = (kind: WarningKind, page: WebsitePage | null, detail: string) => {
    // One line a page (or a part of the store) for each kind: a fresh template has dozens of these.
    const key = `${kind}|${page?.id ?? part ?? ""}`;
    const known = found.get(key) ?? { kind, page, ...(page ? { place } : { part }), details: [], count: 0 };
    known.count += 1;
    if (detail && !known.details.includes(detail)) known.details.push(detail);
    found.set(key, known);
  };

  const paths = new Set(pages.map((page) => page.path.toLowerCase()));
  const empty = emptyCollections(collections ?? []);
  const checkCollection = (ref: string, page: WebsitePage | null) => {
    if (!collections || !ref) return;
    const collection = collections.find((c) => c.id === ref || c.slug === ref);
    if (!collection) add("missing-collection", page, ref);
    else if (empty.has(collection.id)) add("empty-collection", page, collection.name);
  };
  const checkLink = (raw: string, page: WebsitePage | null) => {
    const href = raw.trim();
    if (whatsappWithoutNumber(href)) return add("whatsapp", page, href);
    const ref = collectionOf(href);
    if (ref) return checkCollection(ref, page);
    if (!href.startsWith("/") || href.startsWith("//")) return undefined;
    let path = (href.split(/[?#]/)[0] ?? "").replace(/\/+$/, "").toLowerCase() || "/";
    try {
      path = decodeURIComponent(path);
    } catch {
      /* as written */
    }
    if (path !== "/" && !paths.has(path) && !RESERVED_PAGE_WORDS.includes(path.slice(1).split("/")[0] ?? "")) add("broken-link", page, href);
    return undefined;
  };

  const walk = (value: unknown, key: string, page: WebsitePage): void => {
    if (typeof value === "string") {
      if (/href$/i.test(key) || key === "url") checkLink(value, page);
      else if (TEMPLATE_PICTURE.test(value)) add("template-pictures", page, "");
      else if (!/placeholder/i.test(key) && SAMPLE.test(value)) add("sample-text", page, value.trim().slice(0, 50));
    } else if (Array.isArray(value)) value.forEach((item) => walk(item, key, page));
    else if (value && typeof value === "object") Object.entries(value).forEach(([k, inner]) => walk(inner, k, page));
  };

  for (const page of pages) {
    for (const section of normalizeTree(page.draftData).sections) {
      if (isSectionHidden(section) || sectionHidden(section)) continue;
      for (const element of sectionElements(section)) {
        const props = (element.props ?? {}) as Record<string, unknown>;
        for (const [key, value] of Object.entries(props)) {
          if (Array.isArray(value)) {
            value.forEach((entry, i) => {
              place = { sectionId: section.id, elementId: element.id, item: `${key}.${i}` };
              walk(entry, key, page);
            });
            continue;
          }
          place = { sectionId: section.id, elementId: element.id };
          walk(value, key, page);
        }
        place = { sectionId: section.id, elementId: element.id };
        // A band of "what is on offer now" uses its collection only when nothing is.
        if (typeof props.collection === "string" && props.source !== "offers") checkCollection(props.collection.trim(), page);
      }
    }
  }

  if (look) {
    part = "header";
    for (const link of look.header.menu ?? []) checkLink(link.href, null);
    const shellText = (words: string | undefined) => {
      if (words && SAMPLE.test(words)) add("sample-text", null, words.trim().slice(0, 50));
    };
    // The header's own parts, one arrangement or one a screen: a link left empty opens nothing.
    const zones = look.header.zones as Record<string, unknown> | undefined;
    for (const arranged of [zones, zones?.base, zones?.tablet, zones?.mobile]) {
      for (const link of Object.values(readZones(arranged) ?? {}).flat()) {
        shellText(link.label);
        if (link.type === "link" && link.href?.trim()) checkLink(link.href, null);
      }
    }
    part = "footer";
    for (const link of (look.footer.groups ?? []).flatMap((group) => group.links)) checkLink(link.href, null);
    for (const feature of readFeatures(look.footer.features)) {
      shellText(feature.label);
      if (feature.href?.trim()) checkLink(feature.href, null);
    }
    part = "announcement";
    const { announcement } = look;
    if (announcement.enabled) {
      if (announcement.href?.trim()) checkLink(announcement.href, null);
      for (const message of announcement.messages) {
        const freeShipping = PROMISES_FREE_SHIPPING.test(message);
        if (freeShipping && offers?.freeShipping === false) add("free-shipping", null, message.trim());
        if (PROMISES_DISCOUNT.test(message) && offers?.discount === false) add("discount", null, message.trim());
      }
    }
  }
  return [...found.values()];
}
