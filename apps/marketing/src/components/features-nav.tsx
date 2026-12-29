"use client";

import { useEffect, useRef, useState } from "react";
import type { FeaturesCopy } from "@/content/features";
import { matchesQuery } from "@/lib/searchable";
import { MagnifyingGlass, X } from "./icons";

type NavSection = { id: string; label: string; title: string };

/**
 * The way through /features, always in reach: the subjects, the one being
 * read marked, and a search over the features. Beside the list on a
 * computer, a bar under the header below that, where the subjects are a menu
 * and, on a phone, the search a button whose field takes the menu's place
 * (features.css). The search hides what does not match in the page the
 * server drew (`data-ft-section`, `data-ft-head`, `data-ft-card`,
 * `data-ft-extra` in feature-section.tsx), so the words are sent once; a
 * feature is also found by the other words merchants use for it
 * (`data-ft-also`), and a subject whose name matches stays whole. Without the script the links still
 * work and every feature is shown. The page keys it by language: the other
 * language's page is drawn whole, so the search starts again empty.
 */
export function FeaturesNav({ sections, copy }: { sections: NavSection[]; copy: FeaturesCopy["bar"] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");
  const [query, setQuery] = useState("");
  // On a phone the field takes the menu's place while it is open.
  const [searching, setSearching] = useState(false);
  // Sections with a match while searching; null when nothing is typed.
  const [found, setFound] = useState<string[] | null>(null);
  const side = useRef<HTMLElement>(null);
  const field = useRef<HTMLInputElement>(null);

  // The section being read: the last shown one whose top has passed a third
  // of the window.
  useEffect(() => {
    let ticking = false;
    const paint = () => {
      ticking = false;
      const line = window.innerHeight * 0.3;
      let current: string | undefined;
      for (const { id } of sections) {
        const el = document.getElementById(id);
        if (!el || el.hidden) continue;
        if (current !== undefined && el.getBoundingClientRect().top > line) break;
        current = id;
      }
      if (current) setActive(current);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections, found]);

  // In a low window the subjects scroll in their own column: keep the marked one in sight.
  useEffect(() => {
    const nav = side.current;
    const link = nav?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!nav || !link || nav.scrollHeight <= nav.clientHeight) return;
    const a = link.getBoundingClientRect();
    const b = nav.getBoundingClientRect();
    if (a.top >= b.top && a.bottom <= b.bottom) return;
    nav.scrollBy({ top: a.top + a.height / 2 - (b.top + b.height / 2) });
  }, [active]);

  useEffect(() => {
    if (searching) field.current?.focus();
  }, [searching]);

  const shown = found ? sections.filter((s) => found.includes(s.id)) : sections;
  const current = shown.some((s) => s.id === active) ? active : (shown[0]?.id ?? "");

  const go = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    setActive(id);
    target.scrollIntoView({ block: "start" });
    window.history.replaceState(null, "", `#${id}`);
  };

  const search = (text: string) => {
    setQuery(text);
    const typed = text.trim();
    const hits: string[] = [];
    document.querySelectorAll<HTMLElement>("[data-ft-section]").forEach((section) => {
      const head = section.querySelector("[data-ft-head]")?.textContent ?? "";
      const whole = !typed || matchesQuery(head, typed);
      let any = whole;
      section.querySelectorAll<HTMLElement>("[data-ft-card]").forEach((card) => {
        card.hidden = !whole && !matchesQuery(`${head} ${card.textContent ?? ""} ${card.dataset.ftAlso ?? ""}`, typed);
        if (!card.hidden) any = true;
      });
      section.querySelectorAll<HTMLElement>("[data-ft-extra]").forEach((extra) => {
        extra.hidden = !whole;
      });
      section.hidden = !any;
      if (any) hits.push(section.id);
    });
    setFound(typed ? hits : null);

    // The results start at the top of the list: bring it back into view.
    const list = document.getElementById("ft-list");
    if (typed && list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: "start" });
  };

  const clear = () => {
    search("");
    setSearching(false);
  };

  return (
    <>
      <div className={`ft-bar${searching ? " is-searching" : ""}${query ? " has-query" : ""}`}>
        <div className="ft-bar__in">
          <nav ref={side} className="ft-bar__nav" aria-label={copy.navLabel}>
            <ul>
              {shown.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    data-id={section.id}
                    aria-current={section.id === current ? "location" : undefined}
                    onClick={() => setActive(section.id)}
                  >
                    {section.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <label className="ft-bar__jump">
            <span className="sr-only">{copy.jumpLabel}</span>
            <select value={current} onChange={(event) => go(event.target.value)}>
              {shown.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.title}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="lz-icon ft-bar__open"
            aria-label={copy.openSearch}
            onClick={() => setSearching(true)}
          >
            <MagnifyingGlass size={20} />
          </button>

          <div className="ft-bar__search" role="search">
            <MagnifyingGlass size={18} />
            <input
              ref={field}
              type="search"
              value={query}
              onChange={(event) => search(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") clear();
              }}
              placeholder={copy.searchPlaceholder}
              aria-label={copy.searchLabel}
              enterKeyHint="search"
              autoComplete="off"
            />
            <button type="button" className="lz-icon ft-bar__clear" aria-label={copy.clearSearch} onClick={clear}>
              <X size={18} />
            </button>
          </div>
        </div>
      </div>

      <div role="status">
        {found && found.length === 0 ? (
          <div className="ft-empty">
            <p>{copy.empty}</p>
            <button type="button" className="lz-link" onClick={clear}>
              {copy.clearSearch}
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
