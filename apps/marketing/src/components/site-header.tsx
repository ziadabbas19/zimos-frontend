"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { FocusEvent as ReactFocusEvent, MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/provider";
import { isPlainClick, keepTop, restorePlace } from "@/lib/keep-place";
import { LOGIN_URL, REGISTER_URL } from "@/lib/urls";
import { List, X } from "./icons";
import { LocalePill } from "./locale-pill";
import { LocaleSegment } from "./locale-segment";
import { ThemeToggle, restoreTheme } from "./theme-toggle";
import { ZimosLogo } from "./zimos-logo";

/** Narrower than this, the links are in the sheet (landing.css, the same number). */
const SHEET_BELOW = 1024;

/**
 * The bar on every page, across the top of the window and always in reach:
 * the logo, the links, then the language and the theme, sign in, and the way
 * in. It stays still as the page scrolls; a hairline under it says there is
 * something above. On the home page it is a bar of its own over the page's
 * grounds, dark over the dark ones. Below 1024px the links move into a sheet that opens over
 * the page from the menu button and closes on a choice, Esc, a click or a
 * focus outside, or the screen growing back; on a phone the theme waits
 * there too, and the language keeps its place in the bar (the owner,
 * 2026-11-14: in the header, short).
 *
 * On the home page the links go to its sections, and the one being read is
 * marked; from another page they open the home page at that section, or the
 * page that has the subject to itself (features, pricing).
 *
 * The logo goes to the top of the home page: on the home page it scrolls
 * up; from another page it opens the home page at its top. The page this
 * header mounts on puts back, before it is painted, the light/dark theme
 * and a place kept by the logo or the language switch (lib/keep-place.ts).
 */
export function SiteHeader() {
  const { locale, dict } = useI18n();
  const { nav } = dict;
  const pathname = usePathname();
  const home = `/${locale}`;
  const atHome = pathname === home;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [atOpening, setAtOpening] = useState(true);
  const [reading, setReading] = useState("");
  const [overDark, setOverDark] = useState(true);
  const bar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sheetId = useId();

  // The theme first: measuring the page for the place would otherwise draw
  // it once in the wrong theme, and the colour transitions would show.
  useLayoutEffect(() => {
    restoreTheme();
    if (pathname) restorePlace(pathname);
  }, [pathname]);

  // Next's own scroll on these links lands the page in the middle (the
  // sticky header sits above `scroll-padding-top`, so Next scrolls each part
  // of the page into view in turn, smoothly, and the header's turn wins), and
  // the home page's own address does not scroll at all. The logo does it.
  const onLogo = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    setOpen(false);
    if (!isPlainClick(event)) return;
    if (atHome) {
      event.preventDefault();
      if (window.location.hash) window.history.replaceState(null, "", home);
      window.scrollTo({ top: 0 });
    } else {
      keepTop(home);
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While the opening's own way in is on the screen, the bar's is only an outline: one filled button at a time.
  useEffect(() => {
    const ways = atHome ? document.querySelector("[data-section=hero] .lz-ctas") : null;
    if (!ways || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setAtOpening(entry.isIntersecting), { rootMargin: "-76px 0px 0px 0px" });
    observer.observe(ways);
    return () => observer.disconnect();
  }, [atHome]);

  // The home page's bar floats over its grounds, and takes the colours of the
  // one behind it: the line watched runs through the bar's middle.
  useEffect(() => {
    if (!atHome || typeof IntersectionObserver === "undefined") return;
    const grounds = document.querySelectorAll("[data-ground=dark]");
    let observer: IntersectionObserver | null = null;
    const watch = () => {
      observer?.disconnect();
      const under = new Set<Element>();
      observer = new IntersectionObserver(
        (entries) => {
          for (const { isIntersecting, target } of entries) {
            if (isIntersecting) under.add(target);
            else under.delete(target);
          }
          setOverDark(under.size > 0);
        },
        { rootMargin: `-44px 0px ${45 - window.innerHeight}px 0px` }
      );
      grounds.forEach((ground) => observer?.observe(ground));
    };
    watch();
    window.addEventListener("resize", watch);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", watch);
    };
  }, [atHome]);

  // The section being read: the one crossing a line a third of the way down.
  useEffect(() => {
    if (!atHome || typeof IntersectionObserver === "undefined") return;
    const sections = Array.from(document.querySelectorAll("main section[id]"));
    const crossing = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target.id);
          else crossing.delete(entry.target.id);
        }
        setReading(crossing.values().next().value ?? "");
      },
      { rootMargin: "-33% 0px -66% 0px" }
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [atHome]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    const onClick = (event: MouseEvent) => {
      if (!bar.current?.contains(event.target as Node)) setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= SHEET_BELOW) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  // Tabbed past the sheet's last link: what has the focus must not be under it.
  const onBlur = (event: ReactFocusEvent<HTMLElement>) => {
    if (open && event.relatedTarget && !bar.current?.contains(event.relatedTarget as Node)) setOpen(false);
  };

  const section = (id: string) => (atHome ? `#${id}` : `${home}#${id}`);
  const links = [
    { href: section("platform"), label: nav.platform, id: "platform" },
    { href: section("templates"), label: nav.templates, id: "templates" },
    { href: section("integrations"), label: nav.integrations, id: "integrations" },
    { href: `${home}/features`, label: nav.features },
    { href: atHome ? "#pricing" : `${home}/pricing`, label: nav.pricing, id: "pricing" },
  ];
  const current = ({ href, id }: (typeof links)[number]) => {
    if (href === pathname) return "page";
    return atHome && id === reading ? "location" : undefined;
  };

  return (
    <header ref={bar} onBlur={onBlur} className={`lz-top${atHome ? " lz-top--float" : ""}${atHome && overDark ? " dark" : ""}${scrolled ? " is-scrolled" : ""}${open ? " is-open" : ""}`}>
      <a className="lz-skip" href="#main">
        {nav.skipToContent}
      </a>

      <div className="lz-top__in">
        <Link href={home} prefetch={atHome ? false : undefined} scroll={false} aria-label={nav.homeAria} className="lz-top__brand" onClick={onLogo}>
          <ZimosLogo height={30} />
        </Link>

        <nav className="lz-top__links" aria-label={nav.primaryLabel}>
          {links.map((link) => (
            <a key={link.href} href={link.href} aria-current={current(link)}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="lz-top__end">
          {/* On the home page the other language's page is fetched on the click, not ahead of it: its pictures came with it. */}
          <LocalePill prefetch={atHome ? false : undefined} />
          <ThemeToggle className="lz-icon lz-top__theme" />
          <a href={LOGIN_URL} className="lz-top__login">
            {nav.signIn}
          </a>
          <a href={REGISTER_URL} className={`lz-btn lz-btn--sm lz-top__cta${atHome && atOpening ? " lz-btn--line" : ""}`}>
            {nav.createStore}
          </a>
          <button
            ref={menuButton}
            type="button"
            className="lz-icon lz-top__menu"
            aria-expanded={open}
            aria-controls={sheetId}
            aria-label={open ? nav.closeMenu : nav.openMenu}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <List size={22} />}
          </button>
        </div>
      </div>

      <div className="lz-sheet" id={sheetId} hidden={!open}>
        <nav aria-label={nav.primaryLabel}>
          {links.map((link) => (
            <a key={link.href} href={link.href} aria-current={current(link)} onClick={() => setOpen(false)}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="lz-sheet__row">
          <span>{nav.languageLabel}</span>
          <LocaleSegment />
        </div>
        <div className="lz-sheet__row">
          <span>{nav.themeLabel}</span>
          <ThemeToggle className="lz-icon" />
        </div>
        <div className="lz-sheet__ways">
          <a href={REGISTER_URL} className="lz-btn">
            {nav.createStore}
          </a>
          <a href={LOGIN_URL} className="lz-btn lz-btn--line">
            {nav.signIn}
          </a>
        </div>
      </div>
    </header>
  );
}
