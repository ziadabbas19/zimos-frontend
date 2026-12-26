import { useEffect, useState } from "react";

/** How long typing rests before it becomes a search. */
export const SETTLE_MS = 300;

/**
 * The text typed in a search box, trimmed, once the typing has rested SETTLE_MS:
 * a search is one request for what was meant, not one per letter. Emptying the
 * box is the whole list again at once, with nothing to wait for.
 */
export function useSettledText(typed: string, ms = SETTLE_MS): string {
  const [settled, setSettled] = useState(() => typed.trim());
  const next = typed.trim();
  useEffect(() => {
    if (next === "") {
      setSettled("");
      return;
    }
    const timer = window.setTimeout(() => setSettled(next), ms);
    return () => window.clearTimeout(timer);
  }, [next, ms]);
  return settled;
}
