/* eslint-disable @next/next/no-img-element -- the templates' own pictures, already sized and compressed. */
import type { Locale } from "@/i18n/config";
import { HERO_WALL, galleryShot } from "@/lib/store-shots";

/**
 * What the opening's words stand in front of: a leaning wall of stores, the
 * same one as on the merchant's own Home (apps/merchant-dashboard ZimosBanner).
 * It is decoration, so nothing reads it out, and it waits for the store in
 * front of it to load first. A phone has three of its columns and never asks
 * for the others' pictures.
 */
export function StoreWall({ locale }: { locale: Locale }) {
  return (
    <div className="zm-wall" aria-hidden>
      <div>
        {HERO_WALL.map((column, i) => (
          <div key={i}>
            {column.map((look) => (
              <img key={look} src={galleryShot(look, locale, "desk", "card")} width={720} height={450} alt="" loading="lazy" decoding="async" fetchPriority="low" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
