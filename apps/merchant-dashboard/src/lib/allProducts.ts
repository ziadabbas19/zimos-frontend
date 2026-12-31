import type { Product, ProductListParams } from "@store-builder/api-client";
import { apiClient } from "./apiClient";

const PAGE = 200;
/** Two thousand products: a list to choose from longer than this is no use to anyone. */
const MAX_PAGES = 10;

/**
 * The store's products for a list to choose from, newest first: every page of
 * GET /catalog/products, not the first one alone, so a store with more than 200
 * still finds its older products there. `nextCursor` is null once they are all here.
 */
export async function listAllProducts(
  workspaceId: string,
  filters: Omit<ProductListParams, "limit" | "cursor"> = {}
): Promise<{ products: Product[]; nextCursor: string | null }> {
  const products: Product[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const result = await apiClient.listProducts(workspaceId, { ...filters, limit: PAGE, cursor });
    products.push(...result.products);
    if (!result.nextCursor) return { products, nextCursor: null };
    cursor = result.nextCursor;
  }
  return { products, nextCursor: cursor ?? null };
}
