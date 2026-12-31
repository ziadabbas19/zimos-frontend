"use client";

import { useEffect } from "react";
import { sampleFetch, type SampleStore } from "@/lib/sampleStore";

declare global {
  interface Window {
    /** Set only on a template's preview: the browser's own catalogue calls read the sample too (lib/apiClient). */
    __zimosSampleFetch?: typeof fetch;
  }
}

/**
 * The browser's half of a template shown with its own products
 * (lib/sampleStore): what the page asks for once it is running, such as a tab
 * of the product grid, is answered from the sample as well. Its links and
 * forms stay where they are, because the pages they lead to are the
 * merchant's store, which does not have these products.
 */
export function SampleShop({ sample }: { sample: SampleStore }) {
  useEffect(() => {
    window.__zimosSampleFetch = sampleFetch(sample, (input, init) => window.fetch(input, init));
    const stay = (event: Event) => {
      const link = event.type === "click" ? (event.target as Element | null)?.closest?.("a[href]") : null;
      if (event.type === "submit" || (link && !link.getAttribute("href")?.startsWith("#"))) event.preventDefault();
    };
    window.addEventListener("click", stay, true);
    window.addEventListener("submit", stay, true);
    return () => {
      delete window.__zimosSampleFetch;
      window.removeEventListener("click", stay, true);
      window.removeEventListener("submit", stay, true);
    };
  }, [sample]);
  return null;
}
