import type { Locale } from "@/i18n/config";
import {
  CUTS,
  SHOT_SIZE,
  cutFiles,
  cutThemesOf,
  shotFiles,
  shotSrcSet,
  themesOf,
  type Cut,
  type Device,
  type Screen,
} from "@/lib/product-shots";

/**
 * A screen of the product (lib/product-shots.ts), in the page's theme: both
 * themes are in the HTML and CSS shows one (landing.css `.lz-when-*`), so the
 * right one is there in the first paint, and a hidden lazy picture is never
 * fetched. With `deskFrom` the phone's picture gives way to the computer's
 * from that width of the window up.
 */
export function ProductShot({
  screen,
  device,
  locale,
  alt,
  sizes,
  deskFrom,
}: {
  screen: Screen;
  device: Device;
  locale: Locale;
  alt: string;
  sizes: string;
  deskFrom?: { media: string; sizes: string };
}) {
  const { width, height } = SHOT_SIZE[device];

  return themesOf(screen).map((theme) => (
    <picture key={theme ?? "own"} className={theme ? `lz-when-${theme}` : undefined}>
      {deskFrom ? (
        <source
          media={deskFrom.media}
          srcSet={shotSrcSet(screen, "desk", locale, theme)}
          sizes={deskFrom.sizes}
          width={SHOT_SIZE.desk.width}
          height={SHOT_SIZE.desk.height}
        />
      ) : null}
      <img
        src={shotFiles(screen, device, locale, theme)[0].file}
        srcSet={shotSrcSet(screen, device, locale, theme)}
        sizes={sizes}
        width={width}
        height={height}
        alt={alt}
        loading="lazy"
        decoding="async"
      />
    </picture>
  ));
}

/** A part of a screen in the page's theme, as above: at its own size, or as much smaller as its place is. */
export function ProductCut({ cut, locale, alt }: { cut: Cut; locale: Locale; alt: string }) {
  const [width, height] = CUTS[cut][locale];

  return cutThemesOf(cut).map((theme) => {
    const [once, twice] = cutFiles(cut, locale, theme);
    return (
      <img
        key={theme ?? "own"}
        className={theme ? `lz-when-${theme}` : undefined}
        src={once}
        srcSet={`${once} 1x, ${twice} 2x`}
        width={width}
        height={height}
        alt={alt}
        loading="lazy"
        decoding="async"
      />
    );
  });
}
