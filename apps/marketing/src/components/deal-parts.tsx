/* eslint-disable @next/next/no-img-element -- small pictures, already sized and compressed. */
import type { ReactNode } from "react";

/** What the page's drawn store sells, by each picture's real shape (public/product). */
const GOODS = { iphone: [578, 800], case: [213, 400], charger: [279, 400] } as const;

export function Good({ name }: { name: keyof typeof GOODS }) {
  const [width, height] = GOODS[name];
  return <img src={`/product/${name}.webp`} width={width} height={height} alt="" loading="lazy" decoding="async" />;
}

/** A line of a drawn card that is ticked: chosen, or done. */
export function Ticked({ as, children }: { as: "is-on" | "is-done"; children: ReactNode }) {
  return (
    <p className={`zm-deal__row ${as}`}>
      <i className="zm-deal__tick">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 13 4.5 4.5L19 7" />
        </svg>
      </i>
      {children}
    </p>
  );
}
