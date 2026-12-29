"use client";
/* eslint-disable @next/next/no-img-element -- the templates' own pictures, already sized and compressed. */

import { useRef, useState } from "react";
import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { fill, formatPrice } from "@/lib/format";
import { HERO_ORDER } from "@/lib/sample-store";
import { HERO_STORES, heroShot } from "@/lib/store-shots";

/** The larger picture is for a computer's window alone: a phone has the small one, sharp enough at its size. */
const SIZES = "(min-width: 1024px) 60rem, 15rem";

/**
 * One store on a computer with the same store on a phone in front of it, and
 * the others to see, each under the name of what it sells. The first store's two pictures are the first
 * screen's own, so they are asked for ahead of the page's others; another's
 * are fetched once somebody reaches for it, so the change shows no empty
 * window.
 */
export function StoreStage({ copy, templates, locale }: { copy: HomeCopy["hero"]; templates: HomeCopy["templates"]; locale: Locale }) {
  const [at, setAt] = useState(0);
  const warmed = useRef(new Set([0]));

  const stores = HERO_STORES.map(({ look, kind, byKind }) => ({
    id: look,
    name: byKind ? templates.kinds[kind] : templates.names[look],
    desk: heroShot(look, locale, "desk"),
    // On a large window the top of the whole page, which is drawn wider than the card.
    large: `${heroShot(look, locale, "desk")} 720w, ${heroShot(look, locale, "large")} 1200w`,
    phone: heroShot(look, locale, "phone"),
  }));
  const store = stores[at];

  const warm = (i: number) => {
    if (warmed.current.has(i)) return;
    warmed.current.add(i);
    const { desk, large, phone } = stores[i];
    Object.assign(new Image(), { sizes: SIZES, srcset: large, src: desk });
    new Image().src = phone;
  };

  return (
    <div className="zm-stage">
      <div className="zm-stage__kinds" role="group" aria-label={copy.stagesLabel}>
        {stores.map(({ id, name }, i) => (
          <button key={id} type="button" aria-pressed={i === at} onPointerEnter={() => warm(i)} onFocus={() => warm(i)} onClick={() => setAt(i)}>
            {name}
          </button>
        ))}
      </div>
      <div className="zm-stage__store">
        <div className="zm-stage__desk">
          <div />
          <img src={store.desk} srcSet={store.large} sizes={SIZES} width={720} height={450} alt={fill(copy.deskAlt, { store: store.name })} fetchPriority="high" />
        </div>
        <div className="zm-stage__phone">
          <img src={store.phone} width={260} height={520} alt={fill(copy.phoneAlt, { store: store.name })} fetchPriority="high" />
        </div>
        <p className="zm-stage__order" aria-hidden>
          <span>{copy.flow.order}</span> <b>{formatPrice(HERO_ORDER * 100, "EGP", locale)}</b>
        </p>
      </div>
    </div>
  );
}
