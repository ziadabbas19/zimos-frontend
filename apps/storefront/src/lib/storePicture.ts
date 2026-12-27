import { getImageProps } from "next/image";
import { isOptimizableImage } from "./imageOrigins";

/**
 * A merchant's upload in smaller, modern copies, for markup that draws its own
 * <img> or paints a background: what components/StoreImage gets from
 * next/image, as plain attributes. Null for a picture the optimizer may not
 * fetch (lib/imageOrigins) or never resizes (an SVG): it is drawn as it is.
 */
export function storeSrcSet(src: string, sizes: string): { srcSet: string; sizes: string } | null {
  if (!isOptimizableImage(src)) return null;
  // The width and height only have to be there: the list comes from `sizes`.
  const { srcSet } = getImageProps({ src, alt: "", width: 1200, height: 1200, sizes }).props;
  return srcSet ? { srcSet, sizes } : null;
}

/** The address of one copy, `width` pixels wide (one of next/image's own widths). */
export function storePictureAt(src: string, width: 1200 | 1920): string | null {
  const list = storeSrcSet(src, "100vw")?.srcSet.split(", ") ?? [];
  return list.find((entry) => entry.endsWith(` ${width}w`))?.split(" ")[0] ?? null;
}
