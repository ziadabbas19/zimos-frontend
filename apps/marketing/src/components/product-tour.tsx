"use client";

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import type { HomeCopy } from "@/content/home";
import { TOUR_SCREENS, type TourScreen } from "@/content/home/types";
import type { Locale } from "@/i18n/config";
import type { Device } from "@/lib/product-shots";
import { Arrow } from "./icons";
import { ProductShot } from "./product-shot";

/** A place on a picture, in hundredths of it: from its left and its top, then its width and height. */
type Place = readonly [x: number, y: number, w: number, h: number];
type Places = readonly [Place, Place, Place];

/**
 * Where a screen's three points are on its pictures (content/home
 * `tour.screens.*.points`, the same three on a computer and on a phone). The
 * Arabic screen is the English one turned round, so each has its own.
 * Measured on the captures in public/product: a new capture needs its places
 * measured again.
 */
const PLACES: Record<TourScreen, Record<Device, Record<Locale, Places>>> = {
  store: {
    desk: {
      ar: [[0, 0, 100, 28.7], [0, 32.8, 100, 62.7], [80, 72, 13.4, 5.9]],
      en: [[0, 0, 100, 28.7], [0, 32.8, 100, 62.7], [80, 72, 13.4, 5.9]],
    },
    phone: {
      ar: [[0, 0, 100, 8.9], [0, 14.1, 100, 48.7], [53.6, 44.9, 41.3, 5.6]],
      en: [[0, 0, 100, 8.9], [0, 14.1, 100, 48.7], [53.6, 44.9, 41.3, 5.6]],
    },
  },
  editor: {
    desk: {
      ar: [[1.3, 8.9, 75.7, 89], [78.5, 14.4, 21.5, 77.3], [0.9, 0.7, 27.6, 5.3]],
      en: [[22.9, 8.9, 75.7, 89], [0, 14.4, 21.5, 77.3], [75.5, 0.7, 23.6, 5.3]],
    },
    phone: {
      ar: [[0, 6.5, 100, 86.5], [0, 93, 100, 7], [0, 0, 100, 6.5]],
      en: [[0, 6.5, 100, 86.5], [0, 93, 100, 7], [0, 0, 100, 6.5]],
    },
  },
  home: {
    desk: {
      ar: [[53, 11.3, 24.2, 4.3], [1, 18.5, 76.2, 17], [1, 36.9, 76.2, 56.6]],
      en: [[22.8, 11.3, 23.1, 4.3], [22.8, 18.5, 76.2, 17], [22.8, 36.9, 76.2, 56.6]],
    },
    phone: {
      ar: [[20.8, 9.2, 75.6, 4.1], [3.5, 24.9, 93.1, 31.4], [3.5, 57.5, 93.1, 42.5]],
      en: [[3.7, 9.2, 72.1, 4.1], [3.5, 24.9, 93.1, 31.4], [3.5, 57.5, 93.1, 42.5]],
    },
  },
  orders: {
    desk: {
      ar: [[1, 26.7, 76.2, 4.6], [1.9, 34.6, 74.4, 4.8], [1, 46.8, 76.1, 7.7]],
      en: [[22.8, 26.7, 76.2, 4.6], [23.7, 34.6, 74.4, 4.8], [22.9, 46.8, 77.1, 7.7]],
    },
    phone: {
      ar: [[0, 23.1, 100, 4.7], [3.5, 29.4, 93.1, 4.9], [3.5, 35.4, 93.1, 12.6]],
      en: [[0, 23.1, 100, 4.7], [3.5, 29.4, 93.1, 4.9], [3.5, 35.4, 93.1, 12.6]],
    },
  },
  analytics: {
    desk: {
      ar: [[1, 28.7, 25, 4.3], [1, 41.4, 76.3, 36.7], [27.7, 10.5, 49.5, 5.6]],
      en: [[73.1, 28.7, 25.8, 4.3], [22.7, 41.4, 76.3, 36.7], [22.7, 10.5, 52.6, 5.6]],
    },
    phone: {
      ar: [[19.6, 30.9, 76.8, 4.2], [3.5, 46.5, 93.1, 37.5], [3.7, 7.9, 92.7, 5.2]],
      en: [[3.7, 30.9, 79.2, 4.2], [3.5, 46.5, 93.1, 37.5], [3.7, 7.9, 92.7, 5.2]],
    },
  },
};

/** The place on both pictures; home.css takes the phone's or the computer's. */
function placeStyle(phone: Place, desk: Place): CSSProperties {
  const [x, y, w, h] = phone;
  const [dx, dy, dw, dh] = desk;
  return { "--x": x, "--y": y, "--w": w, "--h": h, "--dx": dx, "--dy": dy, "--dw": dw, "--dh": dh } as CSSProperties;
}

/** Its number: on the phone's edge beside the place, and at the place's own first corner on a computer. */
function pinStyle(phone: Place, desk: Place, locale: Locale): CSSProperties {
  const [x, y, w] = desk;
  return { "--y": phone[1] + phone[3] / 2, "--dx": locale === "ar" ? x + w : x, "--dy": y } as CSSProperties;
}

/** The picture drawn close to a place: as large as fits it, twice at most, and never past the picture's own edges. */
function closeTo([x, y, w, h]: Place): CSSProperties {
  const scale = Math.max(1, Math.min(1.9, 96 / w, 96 / h));
  const shift = (at: number, size: number) => Math.min(0, Math.max(100 - 100 * scale, 50 - (at + size / 2) * scale));
  return { "--zoom": scale, "--tx": `${shift(x, w)}%`, "--ty": `${shift(y, h)}%` } as CSSProperties;
}

/**
 * The product, to look around without an account: five of its own screens,
 * each a tab with what it is for and three places on it worth knowing, with
 * the same number on the screen and beside the words. Pointing at one, or
 * coming to it with the keyboard, lights its place; choosing it keeps it lit
 * and, on a computer, brings it close enough to read. A phone gets the
 * product's own phone screens, already at the size they are used at, so
 * there the place is only lit. The numbers on the screen are for a pointer
 * and a finger: the words beside it do the same from the keyboard.
 *
 * Changing the screen is a change of windows: the one left steps back and the
 * one opened comes over it, from the side its tab is on (home.css, "The
 * windows change places"). It is the browser's own view transition, so where
 * there is none, or less motion is asked for, the screen simply changes; so
 * it does from the keyboard, where one arrow may follow another at once.
 *
 * Tabs as the ARIA pattern has them: one stop for Tab, the arrow keys (the
 * other way round in Arabic), Home and End between them. Every screen's
 * words are in the page's HTML; its picture is fetched when it is opened, or
 * as soon as someone comes near the tabs.
 */
export function ProductTour({ copy, locale }: { copy: HomeCopy["tour"]; locale: Locale }) {
  const [screen, setScreen] = useState<TourScreen>(TOUR_SCREENS[0]);
  const [lit, setLit] = useState<number | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const warmed = useRef(false);
  const changing = useRef<ViewTransition | null>(null);
  const id = useId();

  const show = (next: TourScreen) => {
    setScreen(next);
    setLit(null);
    setHeld(null);
  };

  const open = (next: TourScreen) => {
    const page = document.documentElement;
    const still = !document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (next === screen || still) return show(next);

    const onward = TOUR_SCREENS.indexOf(next) > TOUR_SCREENS.indexOf(screen);
    page.setAttribute("data-tour", onward === (page.dir === "rtl") ? "from-left" : "from-right");
    const change = document.startViewTransition(() => flushSync(() => show(next)));
    changing.current = change;
    // Another tab pressed meanwhile ends this change; the page is then that one's.
    change.ready.catch(() => {});
    change.finished.finally(() => {
      if (changing.current === change) page.removeAttribute("data-tour");
    });
  };

  /** The other screens' pictures, in the page's theme, ahead of the first tab pressed. */
  const warm = () => {
    if (warmed.current) return;
    warmed.current = true;
    const theme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    root.current
      ?.querySelectorAll<HTMLImageElement>(`[hidden] .lz-when-${theme} img, [hidden] picture:not([class]) img`)
      .forEach((img) => {
        img.loading = "eager";
      });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = document.documentElement.dir === "rtl";
    const at = TOUR_SCREENS.indexOf(screen);
    const last = TOUR_SCREENS.length - 1;
    const to = {
      ArrowRight: at + (rtl ? -1 : 1),
      ArrowLeft: at + (rtl ? 1 : -1),
      Home: 0,
      End: last,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = TOUR_SCREENS[to < 0 ? last : to > last ? 0 : to];
    show(next);
    const tab = document.getElementById(`${id}-tab-${next}`);
    tab?.focus({ preventScroll: true });
    tab?.scrollIntoView?.({ block: "nearest", inline: "center" });
  };

  return (
    <div ref={root} onPointerEnter={warm} onFocus={warm}>
      <div className="zm-tabs" role="tablist" aria-label={copy.tabsLabel} onKeyDown={onKeyDown}>
        {TOUR_SCREENS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`${id}-tab-${name}`}
            aria-selected={name === screen}
            aria-controls={`${id}-panel-${name}`}
            tabIndex={name === screen ? 0 : -1}
            onClick={(event) => {
              open(name);
              event.currentTarget.scrollIntoView?.({ block: "nearest", inline: "center" });
            }}
          >
            {copy.screens[name].tab}
          </button>
        ))}
      </div>

      {TOUR_SCREENS.map((name) => {
        const { title, body, alt, points } = copy.screens[name];
        const active = name === screen;
        const places = { phone: PLACES[name].phone[locale], desk: PLACES[name].desk[locale] };
        const shown = active ? (lit ?? held) : null;
        const close = active && held !== null;
        return (
          <div key={name} className="zm-view" role="tabpanel" id={`${id}-panel-${name}`} aria-labelledby={`${id}-tab-${name}`} hidden={!active}>
            <div className="zm-view__copy">
              <h3>{title}</h3>
              <p>{body}</p>
              <p className="zm-view__hint">{copy.hint}</p>
              <ol className="zm-points">
                {points.map((point, i) => (
                  <li key={point.title}>
                    <button
                      type="button"
                      aria-pressed={active && held === i}
                      onClick={(event) => {
                        setHeld((at) => (at === i ? null : i));
                        // On a phone the screen is above its places: come up as far as this one.
                        const view = event.currentTarget.closest("[role=tabpanel]");
                        view?.querySelectorAll(".zm-place")[i]?.scrollIntoView?.({ block: "nearest" });
                      }}
                      onPointerEnter={(event) => {
                        if (event.pointerType === "mouse") setLit(i);
                      }}
                      onPointerLeave={() => setLit(null)}
                      onFocus={(event) => {
                        if (event.currentTarget.matches(":focus-visible")) setLit(i);
                      }}
                      onBlur={() => setLit(null)}
                    >
                      <b>{point.title}</b>
                      <span>{point.body}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <div className="zm-view__screen lz-rise">
              <div className={`zm-view__stage${close ? " is-close" : ""}`} style={close ? closeTo(places.desk[held]) : undefined}>
                <ProductShot
                  screen={name}
                  device="phone"
                  locale={locale}
                  alt={alt}
                  sizes="19rem"
                  deskFrom={{ media: "(min-width: 1024px)", sizes: "(min-width: 1900px) 75rem, (min-width: 1280px) 62vw, 92vw" }}
                />
                {points.map((point, i) => (
                  <span key={point.title} className={`zm-place${shown === i ? " is-lit" : ""}`} style={placeStyle(places.phone[i], places.desk[i])} aria-hidden />
                ))}
              </div>
              {points.map((point, i) => (
                <button
                  key={point.title}
                  type="button"
                  className={`zm-pin${shown === i ? " is-lit" : ""}`}
                  style={pinStyle(places.phone[i], places.desk[i], locale)}
                  tabIndex={-1}
                  aria-hidden
                  onClick={() => setHeld((at) => (at === i ? null : i))}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setLit(i);
                  }}
                  onPointerLeave={() => setLit(null)}
                >
                  {i + 1}
                </button>
              ))}
              {close ? (
                <button type="button" className="zm-view__whole" onClick={() => setHeld(null)}>
                  {copy.whole}
                </button>
              ) : null}
            </div>
          </div>
        );
      })}

      <a className="lz-link" href={`/${locale}/features`}>
        {copy.link}
        <Arrow size={18} className="lz-arrow" />
      </a>
    </div>
  );
}
