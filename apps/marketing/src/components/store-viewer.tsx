"use client";

/* eslint-disable @next/next/no-img-element -- the captures are already sized and compressed for the page. */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { REGISTER_URL } from "@/lib/urls";
import { GALLERY, LIVE_STORES, OWN_LOOKS, galleryShot } from "@/lib/store-shots";
import { Arrow, X } from "./icons";

type Device = "desk" | "phone";

/** The picture to open on: on a phone, the store as a phone shows it. */
const ownDevice = (): Device => (window.matchMedia?.("(max-width: 639px)").matches ? "phone" : "desk");

/**
 * One store of the gallery, large (store-showcase.tsx opens it, and this
 * file is only fetched then): its whole home page on a computer or on a
 * phone to scroll through, the store before and after it among the ones the
 * gallery is filtered to, and the way in from it. A merchant's own store is
 * shown as the template it became, with the way to the store itself.
 *
 * A native modal <dialog>: the browser keeps the focus inside it, Esc
 * closes it and the page behind stays still (home.css). The arrow keys go
 * to the next and the previous store, the other way round in Arabic. A
 * click on the dark around it closes it too.
 */
export function StoreViewer({
  copy,
  locale,
  list,
  at,
  onMove,
  onClose,
}: {
  copy: HomeCopy["templates"];
  locale: Locale;
  /** The gallery's stores the viewer goes through, by their place in GALLERY. */
  list: number[];
  /** The store open, by its place in GALLERY; null while closed. */
  at: number | null;
  onMove: (to: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<Device>(ownDevice);
  const titleId = useId();

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (at !== null && !el.open) el.showModal?.();
    if (at === null && el.open) el.close?.();
  }, [at]);

  // A new store, or the other device, starts at the top of its page.
  useEffect(() => {
    scroller.current?.scrollTo?.({ top: 0 });
  }, [at, device]);

  const store = at === null ? null : GALLERY[at];
  const step = (by: number) => {
    if (at === null || list.length === 0) return;
    const pos = Math.max(0, list.indexOf(at));
    onMove(list[(pos + by + list.length) % list.length]);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by || (event.target as HTMLElement).closest(".zm-viewer__page")) return;
    event.preventDefault();
    step(document.documentElement.dir === "rtl" ? -by : by);
  };

  const label = (look: string) => (LIVE_STORES[look] ? copy.liveBadge : OWN_LOOKS.includes(look) ? copy.ownBadge : copy.templateLabel.replace("{n}", look));

  return (
    <dialog
      ref={dialog}
      className="zm-viewer"
      aria-labelledby={titleId}
      onClose={() => {
        setDevice(ownDevice());
        onClose();
      }}
      onKeyDown={onKeyDown}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close();
      }}
    >
      {store ? (
        <div className="zm-viewer__box">
          <div className="zm-viewer__top">
            <h3 id={titleId}>
              {copy.names[store.look]}
              <small>
                {copy.kinds[store.kind]} · {label(store.look)}
              </small>
            </h3>
            <div className="zm-viewer__on" role="group" aria-label={copy.viewerLabel}>
              <button type="button" aria-pressed={device === "desk"} onClick={() => setDevice("desk")}>
                {copy.onComputer}
              </button>
              <button type="button" aria-pressed={device === "phone"} onClick={() => setDevice("phone")}>
                {copy.onPhone}
              </button>
            </div>
            <button type="button" className="lz-icon" aria-label={copy.close} onClick={() => dialog.current?.close()}>
              <X size={22} />
            </button>
          </div>

          <div className="zm-viewer__page" ref={scroller} tabIndex={0}>
            <div key={`${store.look}-${device}`} className={device === "phone" ? "is-phone" : undefined}>
              <img
                src={galleryShot(store.look, locale, device, "full")}
                width={device === "phone" ? 520 : 1200}
                alt={`${copy.names[store.look]} — ${device === "phone" ? copy.onPhone : copy.onComputer}`}
                decoding="async"
              />
            </div>
          </div>

          <div className="zm-viewer__foot">
            <div>
              <button type="button" className="lz-icon" aria-label={copy.previous} onClick={() => step(-1)}>
                <Arrow size={20} className="lz-arrow lz-arrow--back" />
              </button>
              <button type="button" className="lz-icon" aria-label={copy.next} onClick={() => step(1)}>
                <Arrow size={20} className="lz-arrow" />
              </button>
              <span>{copy.scrollHint}</span>
            </div>
            {LIVE_STORES[store.look] ? (
              <a href={`https://${LIVE_STORES[store.look].host}`} className="zm-viewer__visit" target="_blank" rel="noopener">
                {copy.visit}
              </a>
            ) : null}
            <a href={REGISTER_URL} className="lz-btn lz-btn--sm" data-template={store.look}>
              {copy.cta}
            </a>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
