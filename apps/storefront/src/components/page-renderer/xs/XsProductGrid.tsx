"use client";

import type { StorefrontProduct } from "@store-builder/api-client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { StoreLink } from "@/components/StoreRoute";
import { XsPicture } from "@/components/xs/XsPicture";
import { createStorefrontApiClient } from "@/lib/apiClient";
import { useDiscountBadge } from "@/lib/discountBadge";
import { formatNumber, formatPrice, type Locale } from "@/lib/i18n";
import { compareAtOf, priceOf, productImages } from "@/lib/product";
import type { MoneyFormat } from "@/lib/moneyFormat";
import { isArabic } from "@/lib/optionWords";
import { useStore } from "@/lib/StoreContext";
import { useXsTokensOverride } from "@/lib/StoreShellContext";
import { XsLookStyles } from "@/components/xs/XsLookStyles";
import { FRAMED_CARD_LOOK, PLAIN_CARD, readCardExtras } from "@/lib/xsCard";
import dynamic from "next/dynamic";

export interface XsGridTab {
  key: string;
  label: string;
  /** A collection id or slug; empty for "everything". */
  collection: string;
}

export interface XsGridCopy {
  search: string;
  searchPlaceholder: string;
  loadMore: string;
  view: string;
  /** The quick-view panel's own words. */
  open: string;
  close: string;
  prev: string;
  next: string;
  empty: string;
  tabs: string;
}

/**
 * `xs_products` — the store's own products in the template's grid: category
 * tabs across the top, a search that opens under them, and "load more".
 *
 * The first page arrives from the server (so it paints, and is crawled,
 * without JavaScript); choosing a tab, searching or loading more asks the
 * storefront API from here. A call that fails leaves what was showing.
 */
/** Two cards across on a phone, four on a wide screen; look 14 leaves a picture at its own size, so it is not told a width. */
const CARD_SIZES = "(max-width: 767px) 50vw, 25vw";

/** The quick-view panel: its code is fetched the first time a shopper opens one. */
const XsQuickView = dynamic(() => import("./XsQuickView").then((m) => m.XsQuickView), { ssr: false });
/** What the merchant added to the card; a store that added nothing downloads none of it. */
const XsCardExtras = dynamic(() => import("./XsCardExtras").then((m) => m.XsCardExtras));

export function XsProductGrid({
  look: ownLook,
  shopPage = false,
  workspaceId,
  currency,
  locale,
  heading,
  text = "",
  linkLabel,
  linkHref,
  tabs,
  onOffer = false,
  bestSelling = false,
  showSearch,
  showDiscount,
  discountLabel = "",
  layout,
  quickView,
  showMore = true,
  eagerRow = 0,
  pageSize,
  initial,
  initialHasMore,
  copy,
}: {
  look: string;
  /** A grid on the store's own pages: its card is the one the merchant chose for them (lib/xsCard `framed`). */
  shopPage?: boolean;
  workspaceId: string;
  currency: string;
  locale: Locale;
  heading: string;
  /** A line under the heading; empty draws none. */
  text?: string;
  /** A link beside the heading ("View all products"); drawn only with both a label and somewhere to go. */
  linkLabel: string;
  linkHref: string | null;
  tabs: XsGridTab[];
  /** Only the products on a running offer (the band's "On an offer now"). */
  onOffer?: boolean;
  /** Most sold first, in every tab, in place of the collection's own order. */
  bestSelling?: boolean;
  showSearch: boolean;
  showDiscount: boolean;
  /** The badge's wording: "{percent}" and "{amount}" (what it saves, in whole units) are filled in. Empty: "-{percent}%". */
  discountLabel?: string;
  /** "slider": one row the shopper moves along, with arrows; otherwise a grid that wraps. */
  layout: "grid" | "slider";
  /** The label on a card opens the product in a panel on this page; otherwise it is part of the link to the product's page. */
  quickView: boolean;
  /** "Load more" under the products while more follow. */
  showMore?: boolean;
  /** How many of the first cards are on the opening screen: fetched with the page, not as they are scrolled to. */
  eagerRow?: number;
  pageSize: number;
  initial: StorefrontProduct[];
  initialHasMore: boolean;
  copy: XsGridCopy;
}) {
  // How the store writes its numbers (lib/moneyFormat).
  const { store } = useStore();
  const format = store?.currencyFormat ?? null;
  const badgeOf = useDiscountBadge(locale, currency);
  const live = useXsTokensOverride();
  const extras = live === undefined ? (store?.cardExtras ?? PLAIN_CARD) : readCardExtras(live);
  const framed = shopPage && extras.framed;
  const look = framed ? FRAMED_CARD_LOOK : ownLook;
  // On the store's own pages the button says the merchant's words; a band has its own (`viewLabel`).
  const viewWords = (shopPage && extras.view) || copy.view;
  const extended = extras.button || extras.saving || extras.colours || extras.stars;
  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [products, setProducts] = useState(initial);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [viewing, setViewing] = useState<StorefrontProduct | null>(null);
  // The products a mouse has rested on: only their second pictures are asked for.
  const [turned, setTurned] = useState<ReadonlySet<string>>(new Set());
  const track = useRef<HTMLDivElement>(null);

  /** Moves the slider along by about one screenful, in the direction the arrow points on this page. */
  function slide(step: number) {
    const row = track.current;
    if (!row) return;
    const rtl = getComputedStyle(row).direction === "rtl";
    row.scrollBy({ left: step * (rtl ? -1 : 1) * row.clientWidth * 0.9, behavior: "smooth" });
  }
  // The newest request wins: a slow answer to an earlier tab never lands on a later one.
  const request = useRef(0);
  // The tab whose products are showing (the server sent the opening one's): a tab is fetched only when it changes,
  // so running the effect again for the same tab (React does in development) asks for nothing.
  const shownTab = useRef(0);

  async function load(nextPage: number, collection: string, search: string, append: boolean) {
    const id = ++request.current;
    setLoading(true);
    try {
      const listing = await createStorefrontApiClient().searchStorefrontProducts(workspaceId, {
        ...(collection ? { collection } : {}),
        sort: bestSelling ? "best_selling" : collection ? "position" : "newest",
        ...(search ? { search } : {}),
        ...(onOffer ? { onOffer: true } : {}),
        page: nextPage,
        limit: pageSize,
      });
      if (id !== request.current) return;
      setProducts((current) => (append ? [...current, ...listing.products] : listing.products));
      setHasMore(listing.hasMore);
      setPage(nextPage);
    } catch {
      /* keep what is showing */
    } finally {
      if (id === request.current) setLoading(false);
    }
  }

  // A new tab starts again from its first page (the server already sent the opening tab's).
  useEffect(() => {
    if (shownTab.current === tab) return;
    shownTab.current = tab;
    void load(1, tabs[tab]?.collection ?? "", query.trim(), false);
    // `query` is applied on submit, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  function onSearch(e: FormEvent) {
    e.preventDefault();
    void load(1, tabs[tab]?.collection ?? "", query.trim(), false);
  }

  return (
    <div className="xs-products" data-xs-look={look} data-card-button={extras.button ? "" : undefined} data-framed={framed ? "" : undefined} data-card-centred={extras.centred ? "" : undefined}>
      {framed && look !== ownLook ? <XsLookStyles looks={[look]} /> : null}
      {heading || text || (linkLabel && linkHref) ? (
        <div className="xs-products__head">
          {heading || text ? (
            <div className="xs-products__intro">
              {heading ? <h2 className="xs-products__heading">{heading}</h2> : null}
              {text ? <p className="xs-products__text">{text}</p> : null}
            </div>
          ) : null}
          {linkLabel && linkHref ? (
            <StoreLink href={linkHref} className="xs-products__all">
              {linkLabel}
            </StoreLink>
          ) : null}
        </div>
      ) : null}

      {(tabs.length > 1 || showSearch) && (
        <div className="xs-products__bar">
          <div className="xs-products__tabs" role="tablist" aria-label={copy.tabs}>
            {tabs.length > 1 &&
              tabs.map((item, index) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={index === tab}
                  className="xs-products__tab"
                  data-active={index === tab ? "" : undefined}
                  onClick={() => setTab(index)}
                >
                  {item.label}
                </button>
              ))}
          </div>
          {showSearch && (
            <button type="button" className="xs-products__tool" aria-expanded={searchOpen} onClick={() => setSearchOpen((open) => !open)}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              {copy.search}
            </button>
          )}
        </div>
      )}

      {showSearch && searchOpen && (
        <form className="xs-products__search" role="search" onSubmit={onSearch}>
          <button type="submit" aria-label={copy.search}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </button>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={copy.searchPlaceholder} autoFocus />
        </form>
      )}

      {products.length === 0 ? (
        <p className="xs-products__empty">{copy.empty}</p>
      ) : (
        <div className="xs-products__stage">
          {layout === "slider" && products.length > 1 ? (
            <>
              <button type="button" className="xs-products__arrow xs-products__arrow--prev" aria-label={copy.prev} onClick={() => slide(-1)}>
                <span aria-hidden>‹</span>
              </button>
              <button type="button" className="xs-products__arrow xs-products__arrow--next" aria-label={copy.next} onClick={() => slide(1)}>
                <span aria-hidden>›</span>
              </button>
            </>
          ) : null}
        <div ref={track} className="xs-products__grid" data-layout={layout === "slider" ? "slider" : undefined} aria-busy={loading || undefined}>
          {products.map((product, index) => {
            // The second picture (the back, by the clothing rail's convention): a look
            // that wants it shows it on hover; the rest leave it undrawn, and unfetched. It joins the
            // card when a mouse first enters it: a page of these used to arrive with the page itself,
            // and a phone, which has nothing to hover with, never asks for one.
            const [image, second] = productImages(product);
            // A product on an offer shows what its best quantity saves; the rest, their own old price.
            const price = priceOf(product);
            const compareAt = compareAtOf(product);
            const saving = onOffer ? product.bundleSaving : null;
            const href = `/products/${product.slug}`;
            // "Choose {option}": the product's first option by name ("Colour"), else the plain label without it.
            const option = Object.keys(product.variants[0]?.optionValues ?? {})[0] ?? "";
            const view = viewLabel(viewWords, option, locale, format);
            const words = (now: number, was: number) => (percent: number) => badgeText(discountLabel, percent, now, was, locale, format);
            const [paid, full] = saving ? [saving.totalAmount, saving.fullAmount] : [price ?? 0, compareAt ?? 0];
            const announced = showDiscount ? badgeOf(paid, full, words(paid, full)) : null;
            const badge = announced ? (
              <span className="xs-products__badge">
                {announced}
                {saving ? ` ${piecesText(saving.quantity, locale, format)}` : null}
              </span>
            ) : null;
            return (
              <article key={product.id} className="xs-products__card">
                <div
                  className="xs-products__media"
                  onPointerEnter={second && !turned.has(product.id) ? (e) => e.pointerType === "mouse" && setTurned((ids) => new Set(ids).add(product.id)) : undefined}
                >
                  <StoreLink href={href} className="xs-products__shot" tabIndex={-1} aria-hidden>
                    {image ? <XsPicture src={image} alt={product.name} className="xs-products__img" sizes={look === "14" ? undefined : CARD_SIZES} loading={index < eagerRow ? "eager" : undefined} /> : null}
                    {image && second && turned.has(product.id) ? (
                      <XsPicture
                        src={second}
                        alt=""
                        className="xs-products__img xs-products__img--alt"
                        sizes={look === "14" ? undefined : CARD_SIZES}
                        // The front gives way only to a back that has arrived.
                        onLoad={(e) => e.currentTarget.toggleAttribute("data-loaded", true)}
                      />
                    ) : null}
                    {extras.badgeUnder ? null : badge}
                  </StoreLink>
                  {quickView ? (
                    <button type="button" className="xs-products__view" aria-label={`${copy.open}: ${product.name}`} onClick={() => setViewing(product)}>
                      {view}
                    </button>
                  ) : (
                    <StoreLink href={href} className="xs-products__view" tabIndex={-1} aria-hidden>
                      {view}
                    </StoreLink>
                  )}
                </div>
                {extras.badgeUnder && badge ? <div className="xs-products__under">{badge}</div> : null}
                <div className="xs-products__meta">
                  <StoreLink href={href} className="xs-products__name">
                    {product.name}
                  </StoreLink>
                  <span className="xs-products__price">
                    {compareAt ? <s>{formatPrice(compareAt, currency, locale, format)}</s> : null}
                    <span>{price !== undefined ? formatPrice(price, currency, locale, format) : "—"}</span>
                  </span>
                </div>
                {extended ? <XsCardExtras product={product} extras={extras} currency={currency} locale={locale} /> : null}
              </article>
            );
          })}
        </div>
        </div>
      )}

      {viewing ? (
        <XsQuickView look={look} product={viewing} currency={currency} locale={locale} showDiscount={showDiscount} labels={{ close: copy.close, open: copy.open }} onClose={() => setViewing(null)} />
      ) : null}

      {hasMore && showMore && (
        <div className="xs-products__more">
          <button
            type="button"
            className="xs-products__more-btn"
            disabled={loading}
            onClick={() => void load(page + 1, tabs[tab]?.collection ?? "", query.trim(), true)}
          >
            {copy.loadMore}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * "Choose {option}" with the product's own option. An option named in the
 * other language ("Choose الخيار") reads as neither: the page's own plain
 * words take its place.
 */
export function viewLabel(label: string, option: string, locale: Locale, format: MoneyFormat | null = null): string {
  if (!label.includes("{option}")) return label;
  const words = label.replace(/\s*\{option\}\s*/, " ").trim();
  if (!option) return words;
  if (words && isArabic(words) !== isArabic(option)) return locale === "ar" ? (format?.addressee === "woman" ? "اختاري" : "اختر") : locale === "fr" ? "Choisir" : "Choose options";
  return label.replace("{option}", option);
}

/** The quantity an offer's saving is for. */
const piecesText = (n: number, locale: Locale, format: MoneyFormat | null) =>
  locale === "ar" ? (n === 2 ? "على قطعتين" : `على ${formatNumber(n, locale, format)} ${n <= 10 ? "قطع" : "قطعة"}`) : locale === "fr" ? `pour ${n}` : `on ${n}`;

/** A discount badge in the band's own words ("{percent}", "{amount}"), "-{percent}%" by default. */
function badgeText(label: string, percent: number, price: number | undefined, compareAt: number | null, locale: Locale, format: MoneyFormat | null): string {
  if (!label.trim()) return `-${percent}%`;
  const amount = price !== undefined && compareAt ? formatNumber(Math.round((compareAt - price) / 100), locale, format) : "";
  return label.replace("{percent}", formatNumber(percent, locale, format)).replace("{amount}", amount);
}
