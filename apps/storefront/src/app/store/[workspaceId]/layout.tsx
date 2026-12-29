import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackToTop } from "@/components/BackToTop";
import { StoreAppInstall } from "@/components/StoreAppInstall";
import { StoreCartSheet } from "@/components/cart/CartSheet";
import { ExitDownsell, NewsletterSignup, SocialProofPopup } from "@/components/offers/lazy";
import { CouponFromLink } from "@/components/offers/CouponBits";
import { EmailSignupPopup, FooterEmailSignup } from "@/components/emailSignup/EmailSignup";
import { HideInFunnel } from "@/components/HideInFunnel";
import { ShopperOnly } from "@/components/ShopperOnly";
import { MobileCategoryStrip } from "@/components/MobileCategoryStrip";
import { PaymentsPreviewBanner } from "@/components/PaymentsPreviewBanner";
import { HolidayBanner } from "@/components/holiday/HolidayBanner";
import { InviteBanner } from "@/components/rewards/InviteBanner";
import { CUSTOMER_REFERRALS_ENABLED, STORE_SKELETONS_ENABLED } from "@/lib/features";
import { NavSkeletonProvider, NavSkeletonSlot } from "@/lib/navSkeleton";
import { StoreFooter } from "@/components/StoreFooter";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreAnalytics } from "@/components/StoreAnalytics";
import { BotGuard } from "@/components/BotGuard";
import { OtpGate } from "@/components/OtpGate";
import { TrackingPixels } from "@/components/TrackingPixels";
import { purchaseTimingOf, storePixelsOf } from "@/lib/adPixels";
import {
  resolveCheckoutForm,
  resolveCheckoutSettings,
  resolveThankYouPage,
  storefrontDesignMeta,
  storefrontGeneralMeta,
  storefrontStoreApp,
  storefrontHolidayOf,
  storeCartSheetOf,
  storeEmailSignupOf,
  storeOffersOn,
} from "@store-builder/api-client";
import { FloatingWhatsapp } from "@/components/FloatingWhatsapp";
import { brandingRemoved } from "@/components/PoweredByZimos";
import { StoreRouteProvider } from "@/components/StoreRoute";
import { canonicalOrigin } from "@/lib/domains";
import { dirFor, getDictionary, intlLocaleFor, arOrEn } from "@/lib/i18n";
import { DocumentLocale, StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { StoreShellProvider } from "@/lib/StoreShellContext";
import { getStoreLocale, storePhone, storeWhatsapp } from "@/lib/storeLocale";
import { brandStyle, getStoreCollections, getStoreState, type UnavailableStore } from "@/lib/storeMeta";
import { storeThemeOf } from "@/lib/brandTheme";
import { xsDarkAccentOf, xsOwnAccent, xsOwnAccentDark, xsShellOf } from "@/lib/xsShell";
import { readXsStorePages } from "@/lib/xsStorePages";
import { readAllStoreWords } from "@/lib/storeWords";
import { XsFooter } from "@/components/xs/XsFooter";
import { XsHeader } from "@/components/xs/XsHeader";
import { XsDarkStyles, XsLookStyles, XsPhoneStyles } from "@/components/xs/XsLookStyles";
import { getStoreColorMode, storeColorModeOptions } from "@/lib/storeColorMode";
import { pageColorModeScript } from "@/lib/pageColorMode";
import { lightenToRead } from "@/lib/xsDarkPalette.mjs";
import { XsTokenStyles } from "@/components/xs/XsTokenStyles";
import { StoreUnavailable } from "@/components/StoreUnavailable";
import { THEME_FONT_CSS } from "@/app/themeFonts";
import { StoreFontFaces } from "@/components/fonts/StoreFontFaces";
import { LiveStoreFonts } from "@/components/fonts/LiveStoreFonts";
import { storeFontRules } from "@/lib/storeFonts";
import { EARLY_TAPS_SCRIPT, EarlyTapsReady } from "@/lib/earlyTaps";
import { ThemeChrome } from "@/components/shell/ThemeChrome";
import { buyBarIsCard } from "@/lib/phoneBar";
import { readDiscountBadge } from "@/lib/discountBadgeSetting";
import { readCardExtras } from "@/lib/xsCard";
import { StoreNavFrame } from "@/components/shell/StoreNavFrame";

/** An unavailable store has no themeSettings; its own default language still counts. */
function localeSource(store: UnavailableStore) {
  const source = { themeSettings: {}, defaultLocale: store.defaultLocale ?? undefined };
  return source;
}
import { getStoreBasePath } from "@/lib/storeRoute";
import { storeIcons } from "@/lib/storeIcons";
import { getEditorView } from "@/lib/editorView";
import { EditorViewBridge } from "@/components/preview/EditorViewBridge";

/**
 * Names the store for search engines and for anything that unfurls a link.
 *
 * `metadataBase` is the store's own subdomain rather than whatever host served
 * this request, because that subdomain is the store's real address: a page
 * reached through `/store/<workspaceId>` is the same page, and the relative
 * canonical each route sets resolves against this into the one public URL for
 * it either way.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}): Promise<Metadata> {
  const { workspaceId } = await params;
  const state = await getStoreState(workspaceId);
  if (state.kind === "unavailable") {
    const t = getDictionary(await getStoreLocale(localeSource(state.store)));
    return { title: { absolute: state.store.name ? `${state.store.name} — ${t.unavailable.metaTitle}` : t.unavailable.metaTitle }, robots: { index: false } };
  }
  const store = state.kind === "ok" ? state.store : null;
  if (!store) return {};

  const locale = await getStoreLocale(store);
  const t = getDictionary(locale);
  // Settings → SEO and general: the title template, description, share
  // image, favicon and Google verification the merchant set, over the defaults.
  const { seo, general } = storefrontGeneralMeta(store);
  const description = seo.description || store.tagline || t.meta.storeDescription(store.name);
  const ogImage = seo.ogImageUrl || store.logoUrl;
  // The tab icon: the merchant's favicon, else the store logo, else the default
  // (lib/storeIcons) — a neutral glyph rather than the ZIMOS mark while the
  // store hides the platform branding.
  const icons = storeIcons({ faviconUrl: general.faviconUrl, logoUrl: store.logoUrl, neutral: brandingRemoved(store) });

  return {
    metadataBase: new URL(canonicalOrigin(store)),
    title: { default: store.name, template: seo.titleTemplate || `%s — ${store.name}` },
    description,
    ...(icons ? { icons } : {}),
    ...(seo.googleSiteVerification ? { verification: { google: seo.googleSiteVerification } } : {}),
    openGraph: {
      type: "website",
      siteName: store.name,
      title: store.name,
      description,
      locale: intlLocaleFor(locale).replace("-", "_"),
      ...(ogImage ? { images: [{ url: ogImage, alt: store.name }] } : {}),
    },
  };
}

/**
 * Wraps every page of one store. It establishes:
 *  - the merchant's brand colours as CSS custom properties, so the whole
 *    subtree (header, buttons, links, badges) picks them up through the
 *    semantic tokens — see the `.brand-theme` block in globals.css;
 *  - the store theme, when the merchant picked one: `data-store-theme` on the
 *    wrapper switches on that theme's palette, type, shapes and hero layout
 *    (globals.css "Store themes"), and the small stylesheet beside it holds
 *    the themes' self-hosted font stacks (app/themeFonts.ts; the editor's
 *    preview page renders it too, for switching). Without a theme the store
 *    renders exactly as it did before themes existed;
 *  - the store's link prefix, resolved once for the client components below it,
 *    since only a server component can tell how the request arrived;
 *  - the store language: `lang`/`dir` on this wrapper, mirrored onto <html> by
 *    <DocumentLocale> because the root layout can't know which store a request
 *    is for;
 *  - for a store that wears an imported template, its light or dark look:
 *    `data-color-mode="dark"` on this wrapper from the shopper's cookie or the
 *    merchant's default (lib/storeColorMode), so the first paint is already
 *    right; the dark stylesheet is linked only by a store that may be dark;
 *  - the shared header/footer, so every page of the store — including one the
 *    merchant built in the website editor — sits under the same branding.
 *    Funnel pages (`/f/…`) are the exception: they draw their own masthead,
 *    so HideInFunnel leaves these two out there;
 *  - the side navigation, for a store that chose it (StoreNavFrame): from
 *    `xl` a column beside everything below. Any other store, and every store
 *    while lib/features has it off, gets exactly what this layout drew before;
 *  - the store's own analytics (StoreAnalytics): one page_view per navigation
 *    for every page of the store, funnel pages included — the funnel layout
 *    nests inside this one, so it deliberately doesn't mount it again. An
 *    unavailable store renders none of this, so it is never tracked.
 */
export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  // Asked beside the store, not after it (a refusal is an empty list).
  const collectionsAsked = getStoreCollections(workspaceId);
  const [state, basePath] = await Promise.all([
    getStoreState(workspaceId),
    getStoreBasePath(workspaceId),
  ]);
  // Suspended, or unpaid past its grace day: every page of the store is the
  // "currently unavailable" page, and none of the store's own content.
  if (state.kind === "unavailable") {
    const locale = await getStoreLocale(localeSource(state.store));
    return <StoreUnavailable store={state.store} locale={locale} />;
  }
  if (state.kind !== "ok") notFound();
  const store = state.store;

  const locale = await getStoreLocale(store);
  const t = getDictionary(locale);
  const collections = await collectionsAsked;
  // The offers switched on: one that is off is neither drawn nor asked for.
  const offersOn = storeOffersOn(store);
  const info: StoreInfo = {
    workspaceId,
    id: store.id,
    slug: store.slug,
    name: store.name,
    currency: store.currency,
    // Where the symbol goes and whether decimals show (dashboard → currencies; lib/moneyFormat).
    currencyFormat: (store as { currencyFormat?: StoreInfo["currencyFormat"] }).currencyFormat ?? null,
    logoUrl: store.logoUrl,
    phone: storePhone(store),
    whatsapp: storeWhatsapp(store),
    // Offered languages: French joins the language switch when it is one (lib/i18n switchLocales).
    languages: (store as { languages?: string[] }).languages ?? [],
    // Re-resolved rather than trusted: an older API without `checkout` must
    // still give the forms the defaults.
    checkout: { ...resolveCheckoutSettings(store.checkout), form: resolveCheckoutForm(store.checkout) } as ReturnType<typeof resolveCheckoutSettings>,
    thankYou: resolveThankYouPage((store as { thankYou?: unknown }).thankYou),
    legal: storefrontDesignMeta(store).legal,
    orderBump: store.orderBump ?? null,
    // The order form's country (lib/storeCountry).
    country: storefrontGeneralMeta(store).general.country,
    // Self delivery: served governorates (and more as the API grows it); absent from older APIs.
    delivery: (store as { delivery?: StoreInfo["delivery"] }).delivery ?? null,
    // A store on holiday, as the API names it (lib/storeHoliday reads it only while the feature is on).
    holiday: storefrontHolidayOf(store),
    // A template's shop pages: the title strip, the product's pictures and tabs (lib/xsStorePages).
    xsPages: readXsStorePages(store.themeSettings),
    buyBarCard: buyBarIsCard(store.themeSettings),
    cardExtras: readCardExtras(store.themeSettings?.xsTokens),
    discountBadge: readDiscountBadge(store.themeSettings?.discountBadge),
    cartSuggestions: store.themeSettings?.cartSuggestions === true,
    deliveryDays: store.themeSettings?.deliveryDays === true,
    // The store's own words on its shop pages (lib/storeWords).
    words: readAllStoreWords(store.themeSettings),
    // Whether the review forms show, and the store's stars (components/reviews).
    reviews: store.reviews ?? null,
    // Where shoppers may sign up for the store's emails (lib/emailSignup); undefined from an older API.
    emailSignup: storeEmailSignupOf(store),
    cartSheet: storeCartSheetOf(store),
    offersOn,
  };
  // GET /store/:workspaceId doesn't name a websiteId yet; read it defensively
  // so events carry it as soon as the API sends one.
  const websiteId = (store as { websiteId?: unknown }).websiteId;
  const theme = storeThemeOf(store.themeSettings);
  // An imported template whose header and footer stand in for the store's own (lib/xsShell).
  const xsShell = xsShellOf(store.themeSettings);
  // Its light or dark look for this shopper, drawn by the server (lib/storeColorMode); always light for any other store.
  const colorOptions = storeColorModeOptions(store.themeSettings);
  const colorMode = await getStoreColorMode(store);
  const dark = Boolean(xsShell) && colorMode === "dark";
  // A store that does not follow the shopper's device never takes its dark mode (lib/pageColorMode).
  const colorModeScript = pageColorModeScript(store.themeSettings, dark ? "dark" : "light");
  // The store's own brand colour as words on the dark ground (scripts/xs-dark.mjs reads it).
  const darkAccent = dark ? xsDarkAccentOf(store.themeSettings) : null;
  const ownAccentText = darkAccent ? lightenToRead(darkAccent) : null;
  // The website editor showing this page in its frame, in its unsaved look (lib/editorView).
  const editorView = await getEditorView(workspaceId);
  // The merchant's ad pixels (dashboard → Marketing), loaded only when one is set.
  const pixels = storePixelsOf(store);
  const { floatingWhatsapp } = storefrontGeneralMeta(store);
  // The fonts the merchant picked for the store, its header and its products (lib/storeFonts); none: nothing is added.
  const storeFonts = storeFontRules(store.themeSettings);

  return (
    <StoreRouteProvider basePath={basePath}>
      <StoreContextProvider locale={locale} store={info}>
        {/* Holds the editor preview's unsaved header/footer settings; empty,
            and so invisible, on every page a shopper sees. */}
        <StoreShellProvider>
          {/* Which main page a link is opening, for its loading shape (STORE_SKELETONS_ENABLED; off, it only passes its children). */}
          <NavSkeletonProvider>
            {/* Reads the search params, hence the Suspense boundary. */}
            <Suspense fallback={null}>
              <StoreAnalytics workspaceId={workspaceId} websiteId={typeof websiteId === "string" ? websiteId : undefined} />
              <BotGuard workspaceId={workspaceId} />
              <OtpGate />
            </Suspense>
            {pixels.length > 0 && (
              // Reads the search params to send page views on navigation.
              <Suspense fallback={null}>
                <TrackingPixels pixels={pixels} purchaseTiming={purchaseTimingOf(store)} />
              </Suspense>
            )}
            {/* suppressHydrationWarning: the editor's preview page puts its
                unsaved theme on this element before hydrating (brandTheme.ts
                previewBootScript); a live store never changes it. */}
            <div
              lang={intlLocaleFor(locale)}
              dir={dirFor(locale)}
              className="brand-theme flex min-h-full flex-1 flex-col bg-paper font-sans text-ink"
              style={ownAccentText ? ({ ...brandStyle(store.themeSettings), "--xs-own-accent-text": ownAccentText } as React.CSSProperties) : brandStyle(store.themeSettings)}
              data-store-theme={theme ?? undefined}
              data-xs-shell={xsShell ?? undefined}
              data-xs-own-accent={xsOwnAccent(store.themeSettings) ? "" : undefined}
              data-xs-own-accent-dark={xsOwnAccentDark(store.themeSettings) ? "" : undefined}
              data-color-mode={dark ? "dark" : undefined}
              suppressHydrationWarning
            >
              {colorModeScript && <script dangerouslySetInnerHTML={{ __html: colorModeScript }} />}
              {/* A press before the page can answer is kept and given back once it can (lib/earlyTaps). */}
              <script dangerouslySetInnerHTML={{ __html: EARLY_TAPS_SCRIPT }} />
              <EarlyTapsReady />
              {theme && <style dangerouslySetInnerHTML={{ __html: THEME_FONT_CSS }} />}
              {storeFonts.css && (
                <>
                  <StoreFontFaces pairs={storeFonts.pairs} />
                  <style dangerouslySetInnerHTML={{ __html: storeFonts.css }} />
                </>
              )}
              <DocumentLocale locale={locale} />
              {/* The editor's unsaved store fonts, live in its preview frame; nothing on a shopper's page. */}
              <LiveStoreFonts />
              {editorView && <EditorViewBridge view={editorView} />}
              {/* The worn template's own stylesheet and its phone header — every page of the store is drawn in it (components/xs/XsLookStyles). */}
              {xsShell && (
                <>
                  <XsLookStyles looks={[xsShell]} />
                  <XsPhoneStyles />
                  {/* The store's own Template look over the template's (lib/xsTokens). */}
                  <XsTokenStyles store={store} look={xsShell} />
                  {/* Its dark mode, for a store that may be drawn dark: after the looks (components/xs/XsLookStyles). */}
                  {colorOptions.capable && <XsDarkStyles />}
                </>
              )}
              <StoreNavFrame store={store} locale={locale} collections={collections}>
                <PaymentsPreviewBanner workspaceId={workspaceId} />
                {/* The band across the top while the store is on holiday; on funnel pages too (HOLIDAY_MODE_ENABLED). */}
                <HolidayBanner />
                {/* A friend's invite from a `?ref=` link, above the store (lib/features); funnel pages keep their own path. */}
                {CUSTOMER_REFERRALS_ENABLED && (
                  <HideInFunnel>
                    <InviteBanner />
                  </HideInFunnel>
                )}
                <HideInFunnel>
                  {xsShell ? (
                    <XsHeader store={store} locale={locale} look={xsShell} colorMode={colorMode} colorModeButton={colorOptions.button} />
                  ) : (
                    // The store's header font (Store settings → Fonts) reaches the name, the menu and the
                    // announcement bar through this box; `contents`, so the sticky header behaves as before.
                    <div data-zf-part="header" className="contents">
                      <StoreHeader store={store} locale={locale} />
                    </div>
                  )}
                  {/* The store's own row of collections on a phone; an imported template has none, and its menu is its own. */}
                  {!xsShell && <MobileCategoryStrip collections={collections} t={t} />}
                </HideInFunnel>
                {STORE_SKELETONS_ENABLED ? (
                  // A navigation to a main page shows its loading shape here (lib/navSkeleton); never on the first load.
                  <NavSkeletonSlot label={t.common.loading}>{children}</NavSkeletonSlot>
                ) : (
                  <div className="flex flex-1 flex-col">{children}</div>
                )}
                <HideInFunnel>
                  {/* The merchant's sign-up form: a band above the footer, or a popup (Offers → Newsletter). */}
                  {offersOn.newsletter && <NewsletterSignup workspaceId={store.id} inEditor={Boolean(editorView)} />}
                  {/* The store's email signup above whichever footer is drawn (Marketing → Email campaigns → Signup placement). */}
                  <FooterEmailSignup />
                  {xsShell ? (
                    <XsFooter store={store} locale={locale} year={new Date().getFullYear()} look={xsShell} />
                  ) : (
                    <StoreFooter store={store} locale={locale} year={new Date().getFullYear()} />
                  )}
                  {/* The cart sheet, every store's: opened by the taps the merchant
                      chose (Store settings → Cart behavior). Funnel pages have no cart, so it
                      steps aside with the rest of the store's chrome. */}
                  <StoreCartSheet />
                  <ShopperOnly inEditor={Boolean(editorView)}>
                    {/* The merchant's exit popup, once per visitor (Offers → Exit popup). */}
                    {offersOn.exitDownsell && <ExitDownsell workspaceId={store.id} />}
                    {/* Sales notifications from real orders (Offers → Sales notifications). */}
                    {offersOn.socialProof && <SocialProofPopup workspaceId={store.id} />}
                    {/* The email signup popup, once per visitor, never at checkout (Signup placement). */}
                    <EmailSignupPopup />
                  </ShopperOnly>
                  {floatingWhatsapp && <FloatingWhatsapp phone={floatingWhatsapp.phone} message={floatingWhatsapp.message} />}
                </HideInFunnel>
                {/* Remembers a ?coupon=CODE link so a checkout applies it — the store's or a funnel's. */}
                <CouponFromLink workspaceId={workspaceId} />
                <BackToTop label={t.common.backToTop} />
                {/* The store as an app for shoppers (Settings → Store app). */}
                <StoreAppInstall app={storefrontStoreApp(store)} locale={arOrEn(locale)} />
                {/* The phone toolbar and floating buttons a store can switch on (themeSettings). */}
                <ThemeChrome store={store} />
              </StoreNavFrame>
            </div>
          </NavSkeletonProvider>
        </StoreShellProvider>
      </StoreContextProvider>
    </StoreRouteProvider>
  );
}
