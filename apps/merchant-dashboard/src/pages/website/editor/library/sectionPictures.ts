/**
 * The picture of each section in the library: the section as the storefront
 * draws it with a template's own products and photos, once in Arabic and once
 * in English (public/sections). A section that draws nothing until the
 * merchant fills it, or that is part of a page rather than a band of its own,
 * keeps its drawing (BlockThumbnail).
 */
export const NO_PICTURE: ReadonlySet<string> = new Set([
  "divider",
  "spacer",
  "html",
  "video",
  "map",
  "social",
  "popup",
  "repeater",
  "cart",
  "cart-summary",
  "order-summary",
  "upsell-actions",
  "variant-selector",
  "bundle-selector",
  "product-3d",
  "product-showcase-3d",
  "living-hero",
  "scroll-story",
  "story-gallery",
  "masonry-grid",
  "reviews-list",
  "collections",
  "collection-tiles",
  "showcase-hero-slider",
  "showcase-category-tiles",
  "showcase-trust-strip",
  "showcase-need-picker",
  "showcase-video-reels",
  "xs-03-video",
  "xs-20-video",
]);

/** Where a preset's picture is, or null for one that keeps its drawing. */
export function sectionPicture(key: string, language: "ar" | "en"): string | null {
  return NO_PICTURE.has(key) ? null : `/sections/${language}/${key}.webp`;
}
