import { useEffect, useRef } from "react";

/**
 * Back from the payment gateway, a browser may show the page exactly as it was
 * left, still "taking you to the payment page", instead of loading it again.
 * `onRestored` puts it back in the shopper's hands.
 */
export function usePageRestored(onRestored: () => void) {
  const latest = useRef(onRestored);
  useEffect(() => {
    latest.current = onRestored;
  });
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => {
      if (e.persisted) latest.current();
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);
}
