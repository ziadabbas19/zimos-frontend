"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { GALLERY, GALLERY_FIRST, LIVE_STORES, STORE_KINDS, cardShot, galleryShot, type StoreKind } from "@/lib/store-shots";
import { REGISTER_URL } from "@/lib/urls";
import { SectionHead } from "./section-head";

// The viewer's code is fetched the first time a store is opened, never before.
const StoreViewer = dynamic(() => import("./store-viewer").then((m) => m.StoreViewer), { ssr: false });

type Filter = StoreKind | "all";

/** The kinds that have a store, in their order. */
const KINDS = STORE_KINDS.filter((kind) => GALLERY.some((store) => store.kind === kind));

/**
 * The templates, each as a whole store (lib/store-shots.ts GALLERY): the top
 * of its home page, on a computer or, on a phone's width, on a phone. The
 * kinds beside the title filter them; unfiltered, the first six show (four
 * on a phone, home.css) and a button brings the rest.
 *
 * The merchants' live stores are templates among the others, and their cards
 * say that they are open. A card opens the viewer (store-viewer.tsx): the store large, on either
 * device, its whole page to scroll through, the next and the previous one a
 * press away. Every store is in the page's HTML (the ones not shown are
 * `hidden`), and without script a card is a link to the store's whole page
 * as a picture.
 */
export function StoreShowcase({ copy, locale }: { copy: HomeCopy["templates"]; locale: Locale }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [all, setAll] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const [opened, setOpened] = useState(false);
  const opener = useRef<HTMLElement | null>(null);

  const inFilter = (i: number) => filter === "all" || GALLERY[i].kind === filter;
  const list = GALLERY.map((_, i) => i).filter(inFilter);
  const whole = all || filter !== "all";

  return (
    <section className="lz-sec zm-stores" id="templates" aria-labelledby="templates-heading" data-section="stores">
      <div className="lz-in">
        <div className="zm-stores__top">
          <SectionHead id="templates-heading" heading={copy.heading} lead={copy.lead} />
          <div className="zm-kinds" role="group" aria-label={copy.kindsLabel}>
            {(["all", ...KINDS] as Filter[]).map((kind) => (
              <button
                key={kind}
                type="button"
                aria-pressed={kind === filter}
                onClick={() => {
                  setFilter(kind);
                  setAll(false);
                }}
              >
                {copy.kinds[kind]}
              </button>
            ))}
          </div>
        </div>

        <ul className={`zm-stores__grid${whole ? " is-whole" : ""}${filter === "all" ? " is-all" : ""}`}>
          {GALLERY.map(({ look }, i) => (
            <li key={look} hidden={!inFilter(i) || (!whole && i >= GALLERY_FIRST)}>
              <a
                className="zm-store"
                href={galleryShot(look, locale, "desk", "full")}
                data-template={look}
                onClick={(event) => {
                  event.preventDefault();
                  opener.current = event.currentTarget;
                  setViewing(i);
                  setOpened(true);
                }}
              >
                <picture className="zm-store__pic">
                  {/* The first is drawn as large as four: its whole page, wide enough to be sharp and cut at no side. */}
                  {i === 0 ? <source media="(min-width: 1024px)" srcSet={galleryShot(look, locale, "desk", "full")} /> : null}
                  <source media="(min-width: 600px)" srcSet={cardShot(look, locale, "desk")} width={720} height={450} />
                  <img src={cardShot(look, locale, "phone")} width={260} height={520} alt="" loading="lazy" decoding="async" />
                </picture>
                <span className="zm-store__name">
                  <b>
                    {copy.names[look]} {LIVE_STORES[look] ? <small>{copy.liveBadge}</small> : null}
                  </b>{" "}
                  <span>{copy.view}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="zm-stores__foot">
          {whole ? (
            <a className="lz-btn" href={REGISTER_URL}>
              {copy.cta}
            </a>
          ) : (
            <button type="button" className="lz-btn lz-btn--line" onClick={() => setAll(true)}>
              {copy.showAll.replace("{n}", String(GALLERY.length))}
            </button>
          )}
          <p>{copy.note}</p>
        </div>
      </div>

      {opened ? (
        <StoreViewer
          copy={copy}
          locale={locale}
          list={list}
          at={viewing}
          onMove={setViewing}
          onClose={() => {
            setViewing(null);
            opener.current?.focus();
          }}
        />
      ) : null}
    </section>
  );
}
