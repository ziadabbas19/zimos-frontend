"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { StoreLink, useIsStoreHome } from "@/components/StoreRoute";
import type { FloatingToolbar as Settings } from "@/lib/phoneBar";
import { useStore } from "@/lib/StoreContext";

/**
 * The phone's bottom bar as a floating card (`themeSettings.toolbar.style`
 * "floating", lib/phoneBar): home, sections, the store's offers raised in the
 * middle, search and WhatsApp (the cart on a store with no WhatsApp).
 *
 * It slides away while the shopper scrolls down and is back as soon as they
 * scroll up, and steps aside where a page pins its own action to the same
 * edge (app/store-sections.css, `[data-sticky-action]`).
 */

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const ICONS = {
  home: <path d="M3.5 11 12 4l8.5 7M5.5 9.5V20H10v-5.5h4V20h4.5V9.5" />,
  sections: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.6" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" />
    </>
  ),
  offer: (
    <>
      <rect x="3.5" y="9" width="17" height="11" rx="1.5" />
      <path d="M2.5 9h19M12 9v11M12 9S10.5 4.5 8 4.5a2 2 0 0 0 0 4.5M12 9s1.5-4.5 4-4.5a2 2 0 0 1 0 4.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  whatsapp: <path d="M20.5 12.5c0 3.6-3.8 6.5-8.5 6.5-1 0-2-.1-2.9-.4L4.5 20l1.2-3.3c-1.4-1.1-2.2-2.6-2.2-4.2C3.5 8.9 7.3 6 12 6s8.5 2.9 8.5 6.5Z" />,
  cart: (
    <>
      <circle cx="9" cy="20" r="1" />
      <circle cx="18" cy="20" r="1" />
      <path d="M3 4h2.5l2.2 11h10.6L20.5 7.5H6.2" />
    </>
  ),
} satisfies Record<string, ReactNode>;

const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" {...stroke} aria-hidden>
    {ICONS[name]}
  </svg>
);

export default function FloatingToolbar({ settings, whatsapp, onCartClick }: { settings: Settings; whatsapp: string | null; onCartClick: (e: MouseEvent<HTMLAnchorElement>) => void }) {
  const { t, locale } = useStore();
  const home = useIsStoreHome();
  const bar = useRef<HTMLElement>(null);
  const ar = locale === "ar";

  // Written on the element, not kept in state: a scroll never re-renders the store.
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const settle = () => {
      frame = 0;
      const y = window.scrollY;
      if (Math.abs(y - last) <= 6) return;
      bar.current?.toggleAttribute("data-away", y > last && y > 140);
      last = y;
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(settle);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  /** A template's header has the sections in its phone menu; any other store goes to the shop page. */
  function openSections(e: MouseEvent<HTMLAnchorElement>) {
    const menu = document.querySelector<HTMLButtonElement>(".xs-phone__toggle");
    if (!menu) return;
    e.preventDefault();
    menu.click();
  }

  return (
    <nav ref={bar} className="zs-tabs" aria-label={t.common.menu}>
      <StoreLink href="/" className="zs-tabs__item" aria-current={home ? "page" : undefined}>
        <Icon name="home" />
        <span>{t.common.home}</span>
      </StoreLink>
      <StoreLink href="/products" className="zs-tabs__item" onClick={openSections}>
        <Icon name="sections" />
        <span>{ar ? "الأقسام" : "Sections"}</span>
      </StoreLink>
      {settings.offer && (
        <StoreLink href={settings.offer.href} className="zs-tabs__item zs-tabs__item--main">
          <span className="zs-tabs__bubble">
            <Icon name="offer" />
          </span>
          <span>{settings.offer.label}</span>
        </StoreLink>
      )}
      <StoreLink href="/products?focus=search" className="zs-tabs__item">
        <Icon name="search" />
        <span>{ar ? "بحث" : "Search"}</span>
      </StoreLink>
      {whatsapp ? (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="zs-tabs__item zs-tabs__item--whatsapp">
          <Icon name="whatsapp" />
          <span>{ar ? "واتساب" : "WhatsApp"}</span>
        </a>
      ) : (
        <StoreLink href="/cart" onClick={onCartClick} className="zs-tabs__item">
          <Icon name="cart" />
          <span>{t.common.cart}</span>
        </StoreLink>
      )}
    </nav>
  );
}
