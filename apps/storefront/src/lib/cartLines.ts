"use client";

import type { CartLine, CartLineProduct, StorefrontProduct } from "@store-builder/api-client";
import { useCatalog } from "./useCatalog";
import { lineImage } from "./variantImage";

/**
 * What a cart line shows of its product: name, page and picture. The cart's
 * own answer brings it (`line.product`), whatever the size of the store. Only
 * with an API from before that is it looked up in the catalogue, which holds
 * the store's first products and may miss the line's.
 */

type Catalog = Map<string, StorefrontProduct>;

/** The catalogue, read only when a line came without its product. `loaded` is false while that is on its way. */
export function useCartCatalog(workspaceId: string | undefined, items: CartLine[] | undefined): { byVariant: Catalog; loaded: boolean } {
  const older = (items ?? []).some((line) => line.product === undefined);
  const { byVariant, loaded } = useCatalog(older ? workspaceId : undefined);
  return { byVariant, loaded: loaded || !older };
}

export function lineProduct(line: Pick<CartLine, "product" | "variantId">, byVariant: Catalog): CartLineProduct | null {
  if (line.product !== undefined) return line.product;
  const found = byVariant.get(line.variantId);
  return found ? { id: found.id, name: found.name, slug: found.slug, imageUrl: lineImage(found, line.variantId) } : null;
}
