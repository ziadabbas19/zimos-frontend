"use client";

import { storefrontDesignMeta, storefrontGeneralMeta, type StorefrontMeta } from "@store-builder/api-client";
import { Fragment, cloneElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { footerSizeCss, footerWidthCss } from "./shellSizes";
import { XsNewsletterForm } from "@/components/page-renderer/xs/XsNewsletterForm";
import { useStore } from "@/lib/StoreContext";
import { DEFAULT_FOOTER_BOTTOM, defaultFooterColumns, readFooterBottom, readFooterColumns, readFooterFeatures, type FooterColumn } from "@/lib/xsLayout";
import { PoweredByZimos, brandingRemoved } from "@/components/PoweredByZimos";
import { ShellLink } from "@/components/ShellLink";
import { SocialLinks } from "@/components/SocialLinks";
import { StoreLink } from "@/components/StoreRoute";
import { StoreRatingBadge, storeRatingOf } from "@/components/reviews/StoreRatingBadge";
import { pageAndPolicyGroups } from "@/lib/footerLinks";
import { getDictionary, type Locale } from "@/lib/i18n";
import { resolveShellLinks, type ResolvedShellLink } from "@/lib/storeShell";
import { useStoreShell } from "@/lib/StoreShellContext";
import { XS_CREDITS, XS_LOGOS } from "@/lib/xsShell";
import { XsFooterFold } from "./XsFooterFold";
import { XsFooterStrip } from "./XsFooterStrip";

/**
 * The footer of an imported template (an "xs" look), drawn in place of the
 * store's own (StoreFooter) on a store whose themeSettings name that look.
 * Styles: app/xs-shell.css.
 *
 * The template's layout — link columns, then a "get in touch" column with the
 * social accounts — filled with the store's own footer, edited in the website
 * editor's Footer panel (`themeSettings.footer`): its link groups, the line
 * under the store's name, and which blocks show. Pages and policies flagged
 * "show in footer" join as columns, as in the store's own footer.
 *
 * The bottom line carries the rights notice and the attribution the
 * template's licence asks for, which is why that part is not a setting.
 *
 * Which columns, in which order, how wide and lined up how — and what the
 * bottom line holds besides the credit — is the merchant's to arrange
 * (`footer.columns` / `footer.bottom`, lib/xsLayout); with nothing arranged
 * it is the template's own footer, exactly as above.
 */
export function XsFooter({ store, locale, year, look }: { store: StorefrontMeta; locale: Locale; year: number; look: string }) {
  const t = getDictionary(locale);
  const { footer } = useStoreShell(store);
  const { store: info } = useStore();

  const builtIn: ResolvedShellLink[] = [
    { key: "home", label: t.common.home, href: "/", external: false },
    { key: "cart", label: t.common.cart, href: "/cart", external: false },
    { key: "track", label: t.common.trackOrder, href: "/track", external: false },
  ];
  const groups = footer.showLinks
    ? (footer.groups?.map((group) => ({ title: group.title, links: resolveShellLinks(group.links, t.common) })) ?? [
        { title: t.footer.links, links: builtIn },
      ])
    : [];
  const pageGroups = pageAndPolicyGroups(store, t);
  const about = footer.text ?? store.tagline;
  const social = storefrontGeneralMeta(store).social;
  const credit = XS_CREDITS[look];
  const creditLine = credit ? (
    <p data-xs-credit="">
      Design: {credit.name} by{" "}
      <a href={credit.href} target="_blank" rel="noopener">
        {credit.author}
      </a>{" "}
      ({credit.licence})
    </p>
  ) : null;
  // The footer's logo: its own picture, else the store's logo (the one the header shows too), else the template's
  // light one, else the name. Where it came from tells the editor's preview whether a new store logo shows here.
  const templateFooterLogo = XS_LOGOS[look]?.footer ?? null;
  const footerLogo = footer.logoAsName ? null : (footer.logoImage ?? store.logoUrl ?? templateFooterLogo);
  const footerLogoSource = footer.logoAsName ? "name" : footer.logoImage ? "own" : store.logoUrl ? "store" : templateFooterLogo ? "template" : "none";
  // The footer's own colours (the editor's Footer panel), as properties app/xs-shell.css reads.
  const own: Record<string, string> = {};
  if (footer.colors?.background) own["--xs-own-foot"] = footer.colors.background;
  if (footer.colors?.text) own["--xs-own-foot-text"] = footer.colors.text;
  if (footer.colors?.heading) own["--xs-own-foot-heading"] = footer.colors.heading;
  // The columns and the bottom line as arranged, else the template's own.
  const columns = readFooterColumns(footer.columns) ?? defaultFooterColumns(groups.length, footer.showBrand);
  const arranged = readFooterBottom(footer.bottom) ?? DEFAULT_FOOTER_BOTTOM;
  const features = readFooterFeatures(footer.features);
  // The policies or the social accounts in the bottom line make it a row across a wide screen, not a stack.
  const acrossBottom = arranged.some((part) => part.type === "policies" || part.type === "social");
  const legal = storefrontDesignMeta(store).legal;
  // ZIMOS's line is the plan's to hide (removeBranding), not the arrangement's: one saved without it still carries it, last.
  const bottom =
    brandingRemoved(store) || arranged.some((part) => part.type === "powered")
      ? arranged
      : [...arranged, { id: "powered", type: "powered" as const }];
  // Its own sizes and column widths, per screen: a small stylesheet of their own (./shellSizes).
  const sizeCss = footerSizeCss(footer.sizes) + footerWidthCss(columns, pageGroups.length);
  const ar = locale === "ar";
  // The store's own stars in the bottom row, just before ZIMOS's line, linking to its reviews page; in the
  // footer's own colour (the look's or the merchant's), and nothing before the first counted review.
  const ratingPart = storeRatingOf(store) ? (
    <span className="xs-part" data-xs-part="rating">
      <StoreRatingBadge store={store} />
    </span>
  ) : null;

  const linkList = (links: ResolvedShellLink[]) => (
    <ul>
      {links.map((item) => (
        <li key={item.key}>
          {item.external ? (
            <ShellLink link={item} className="xs-footer__link" />
          ) : (
            <StoreLink href={item.href} className="xs-footer__link">
              {item.label}
            </StoreLink>
          )}
        </li>
      ))}
    </ul>
  );

  /** One column of the footer, as the template draws a column. */
  function column(col: FooterColumn): ReactNode {
    const style = col.align ? ({ textAlign: col.align } as CSSProperties) : undefined;
    const lines = (col.text ?? "").split(/\n/).map((line) => line.trim()).filter(Boolean);
    switch (col.type) {
      case "group": {
        const group = groups[col.at ?? -1];
        if (!group) return null;
        return (
          <nav key={col.id} className="xs-footer__col" aria-label={group.title || t.footer.links} data-xs-col={col.id} style={style}>
            {footer.fold && group.title ? (
              <XsFooterFold title={group.title}>{linkList(group.links)}</XsFooterFold>
            ) : (
              <>
                {group.title && <h4 className="xs-footer__title">{group.title}</h4>}
                {linkList(group.links)}
              </>
            )}
          </nav>
        );
      }
      case "pages":
        return (
          <Fragment key={col.id}>
            {pageGroups.map((group, i) => (
              <nav key={i} className="xs-footer__col" aria-label={group.title || t.footer.links} data-xs-col={col.id} style={style}>
                {group.title && <h4 className="xs-footer__title">{group.title}</h4>}
                {linkList(group.links)}
              </nav>
            ))}
          </Fragment>
        );
      case "brand":
        return (
          <div key={col.id} className="xs-footer__col" data-xs-col={col.id} style={style}>
            <h4
              className="xs-footer__title"
              data-store-logo=""
              data-logo-source={footerLogoSource}
              data-logo-class="xs-footer__logo"
              data-template-logo={templateFooterLogo ?? undefined}
            >
              {footerLogo ? (
                // A picture on this storefront or the store's media. Sized by the picture itself (app/xs-shell.css),
                // so it stays the plain file; lazy, so the page does not fetch (nor preload) it before the footer is near.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={footerLogo} alt={store.name} loading="lazy" decoding="async" className="xs-footer__logo" data-xs-logo={footerLogoSource === "template" ? "template" : undefined} data-xs-pic="logo" />
              ) : (
                <span className="xs-footer__name" data-xs-pic="logo">
                  {store.name}
                </span>
              )}
            </h4>
            {about && <p className="xs-footer__text">{about}</p>}
            {Object.keys(social).length > 0 && (
              <div className="xs-footer__social">
                <SocialLinks links={social} />
              </div>
            )}
          </div>
        );
      case "contact":
        return (
          <div key={col.id} className="xs-footer__col" data-xs-col={col.id} style={style}>
            <h4 className="xs-footer__title">{col.title ?? (ar ? "تواصل معنا" : "Get in touch")}</h4>
            {info?.phone && (
              <p className="xs-footer__text">
                <a href={`tel:${info.phone}`} className="xs-footer__link" dir="ltr">
                  {info.phone}
                </a>
              </p>
            )}
            {lines.map((line, i) => (
              <p key={i} className="xs-footer__text">
                {line}
              </p>
            ))}
          </div>
        );
      case "newsletter":
        return (
          <div key={col.id} className="xs-footer__col" data-xs-col={col.id} style={style}>
            <h4 className="xs-footer__title">{col.title ?? (ar ? "النشرة البريدية" : "Newsletter")}</h4>
            {lines.length > 0 && <p className="xs-footer__text">{lines.join(" ")}</p>}
            <XsNewsletterForm
              workspaceId={store.id}
              elementId={`footer-${col.id}`}
              formName={col.title ?? (ar ? "النشرة البريدية" : "Newsletter")}
              placeholder={col.placeholder ?? (ar ? "بريدك الإلكتروني" : "Your email address")}
              buttonLabel={col.button ?? (ar ? "اشترك" : "Subscribe")}
              disabled={false}
              copy={
                ar
                  ? { sending: "جارٍ الإرسال…", sent: "تم اشتراكك. شكرًا لك.", error: "تعذّر الاشتراك. حاول مرة أخرى.", needEmail: "اكتب بريدًا إلكترونيًا صحيحًا." }
                  : { sending: "Sending…", sent: "You are subscribed. Thank you.", error: "Could not subscribe. Please try again.", needEmail: "Enter a valid email address." }
              }
            />
          </div>
        );
      case "social":
        return (
          <div key={col.id} className="xs-footer__col" data-xs-col={col.id} style={style}>
            <h4 className="xs-footer__title">{col.title ?? (ar ? "تابعنا" : "Follow us")}</h4>
            <div className="xs-footer__social">
              <SocialLinks links={social} />
            </div>
          </div>
        );
      case "payments": {
        // The ways a shopper can pay, as the merchant names them, one a line; the common ones in Egypt until then.
        const methods = lines.length > 0 ? lines : ar ? ["الدفع عند الاستلام", "فيزا", "ماستركارد", "ميزة", "فودافون كاش", "إنستاباي"] : ["Cash on delivery", "Visa", "Mastercard", "Meeza", "Vodafone Cash", "InstaPay"];
        return (
          <div key={col.id} className="xs-footer__col" data-xs-col={col.id} style={style}>
            <h4 className="xs-footer__title">{col.title ?? (ar ? "طرق الدفع" : "We accept")}</h4>
            {col.image ? (
              // The merchant's own picture, as wide as it is up to the column; its words are the methods' names.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={col.image} alt={methods.join(ar ? "، " : ", ")} loading="lazy" decoding="async" className="xs-footer__pay-image" />
            ) : (
              <ul className="xs-footer__pay">
                {methods.map((method) => (
                  <li key={method}>{method}</li>
                ))}
              </ul>
            )}
          </div>
        );
      }
    }
  }

  /** A column as arranged: left off the screens it is hidden on (xs-shell.css [data-xs-hide]). */
  const placed = (col: FooterColumn) => {
    const node = column(col);
    return col.hide && isValidElement(node) ? cloneElement(node as ReactElement<Record<string, unknown>>, { "data-xs-hide": col.hide.join(" ") }) : node;
  };
  // Each column with the ones that stand under it.
  const stacks = columns.reduce<FooterColumn[][]>((out, col) => {
    if (col.under && out.length > 0) out[out.length - 1].push(col);
    else out.push([col]);
    return out;
  }, []);

  return (
    <footer className="xs-footer" data-raised={footer.raised ? "" : undefined} data-xs-look={look} data-zimos-shell="footer" data-zf-part="footer" style={own as CSSProperties}>
      {/* Whole numbers only, clamped by lib/storeShell (./shellSizes). */}
      {sizeCss ? <style dangerouslySetInnerHTML={{ __html: sizeCss }} /> : null}
      {features.length > 0 && <XsFooterStrip features={features} />}
      <div className="xs-footer__grid">
        {stacks.map((stack) =>
          stack.length === 1 ? (
            placed(stack[0])
          ) : (
            <div key={stack[0].id} className="xs-footer__stack">
              {stack.map(placed)}
            </div>
          )
        )}
      </div>

      <div className="xs-footer__bottom" data-xs-zone="bottom" data-across={acrossBottom ? "" : undefined}>
        {/* The licence's credit stays whatever the merchant arranges: after the rights line, else first. */}
        {!bottom.some((part) => part.type === "rights") && creditLine}
        {bottom.map((part) =>
          part.type === "rights" ? (
            <Fragment key={part.id}>
              <p data-xs-part={part.id}>{part.label ? `© ${year} ${part.label}` : t.footer.rights(store.name, year)}</p>
              {creditLine}
            </Fragment>
          ) : part.type === "powered" ? (
            <Fragment key={part.id}>
              {ratingPart}
              {!brandingRemoved(store) && (
                <span className="xs-part" data-xs-part={part.id}>
                  <PoweredByZimos label={t.footer.poweredBy} />
                </span>
              )}
            </Fragment>
          ) : part.type === "social" ? (
            <div key={part.id} className="xs-footer__social" data-xs-part={part.id}>
              <SocialLinks links={social} />
            </div>
          ) : part.type === "policies" ? (
            legal.length > 0 && (
              // The browser's own disclosure: it opens before the page's code arrives, and its links are in the page.
              <details key={part.id} className="xs-footer__policies" data-xs-part={part.id}>
                <summary>{part.label ?? t.policies.title}</summary>
                <ul>
                  {legal.map((key) => (
                    <li key={key}>
                      <StoreLink href={`/policies/${key.replace(/_/g, "-")}`}>{t.policies[key]}</StoreLink>
                    </li>
                  ))}
                </ul>
              </details>
            )
          ) : (
            <p key={part.id} data-xs-part={part.id}>
              {part.label}
            </p>
          )
        )}
        {/* No ZIMOS line in this bottom row: the stars come last. */}
        {!bottom.some((part) => part.type === "powered") && ratingPart}
      </div>
    </footer>
  );
}
