"use client";

import { useEffect } from "react";
import { sendContextEvent } from "@/lib/analyticsEvents";

/**
 * Tells the store's analytics what a search found, once each time its results
 * are opened (STORE_MEASURES_ENABLED). The page draws it only for a search with
 * no filter on it: a filter that leaves nothing is not a product the shop lacks.
 */
export function SearchResultsReport({ query, results }: { query: string; results: number }) {
  useEffect(() => {
    sendContextEvent({ name: "search_results", data: { query, results } });
    // The count may be refreshed while the page is open; the search is still one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);
  return null;
}
