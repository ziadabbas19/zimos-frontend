import { useId } from "react";
import type { Website } from "@store-builder/api-client";
import { IconCard, IconCart, IconCheck, IconEdit, IconPackage, IconProtection, IconStock, type IconComponent } from "@/components/icons";
import { ViewLink } from "@/components/ViewLink";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { storePageName, type StorePath } from "../editor/StorePageList";
import { XS_ONLY_ENABLED as XS_ONLY } from "@/lib/features";
import { PAGE_CARD, PAGE_GRID } from "./SitePages";

const STRINGS = {
  en: {
    title: "Shop pages",
    note: "Every store has them, and they fill themselves",
    thanks: "Thank you",
    thanksPath: "After an order",
    policies: "Policies",
  },
  ar: {
    title: "صفحات الشراء",
    note: "موجودة في كل متجر، وتمتلئ وحدها",
    thanks: "صفحة الشكر",
    thanksPath: "بعد الطلب",
    policies: "السياسات",
  },
} satisfies Messages;

/** Where a page of the shop is set on a store whose editor does not open it (WebsiteEditorPage `xsEditor`). */
const SET_IN: Record<StorePath, string> = {
  "/products": "/catalog",
  "/product": "/catalog",
  "/cart": "/store-settings/cart",
  "/checkout": "/store-settings/checkout-form",
};

const SHOP_ICON: Record<StorePath, IconComponent> = {
  "/products": IconStock,
  "/product": IconPackage,
  "/cart": IconCart,
  "/checkout": IconCard,
};

/**
 * The pages a store has without making them: the catalogue, a product, the
 * cart, checkout, the thank-you page and the policies. They are not pages of
 * the site (no draft, nothing to publish), so they stand apart from those.
 * Each opens where it is changed: the editor's preview of it (`?store=`) on a
 * store whose editor shows them, else its own settings.
 */
export function ShopPages({ site }: { site: Website }) {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const { currentWorkspace } = useWorkspace();
  const titleId = useId();
  const look = currentWorkspace?.themeSettings?.xsLook;
  const inEditor = XS_ONLY || (typeof look === "string" && look !== "");
  const shop = (Object.keys(SET_IN) as StorePath[]).map((path) => ({
    id: path,
    name: storePageName(path, locale),
    // One product stands for all of them: its address is each product's own.
    sub: path === "/product" ? "/products/…" : path,
    icon: SHOP_ICON[path],
    to: inEditor ? `/website/${site.id}/edit?store=${encodeURIComponent(path)}` : SET_IN[path],
  }));
  const rows = [
    ...shop,
    { id: "thanks", name: t.thanks, sub: t.thanksPath, icon: IconCheck, to: "/store-settings/thank-you" },
    { id: "policies", name: t.policies, sub: "/policies", icon: IconProtection, to: "/store-settings/policies" },
  ];

  return (
    <section data-slot="shop-pages" aria-labelledby={titleId} className="mt-3 min-w-0">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h2 id={titleId} className="font-display text-lg font-semibold text-ink">
          {t.title}
        </h2>
        <span className="text-[13px] text-ink-soft">{t.note}</span>
      </div>
      <ul className={PAGE_GRID}>
        {rows.map((row) => {
          const RowIcon = row.icon;
          return (
            <li key={row.id} className="min-w-0">
              <ViewLink to={row.to} className={PAGE_CARD}>
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <RowIcon className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{row.name}</span>
                  <span className="mt-0.5 flex min-w-0 text-xs text-ink-soft">
                    <bdi dir={row.sub.startsWith("/") ? "ltr" : undefined} className="truncate">
                      {row.sub}
                    </bdi>
                  </span>
                </span>
                <IconEdit className="size-4 shrink-0 text-ink-soft transition-colors group-hover:text-primary" aria-hidden />
              </ViewLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
