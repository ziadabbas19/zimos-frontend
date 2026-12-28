"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { logoSurfaceAt } from "@/lib/logoGround";
import { ZimosLogo } from "./ZimosLogo";

/**
 * The ZIMOS logo in the export made for the ground it stands on
 * (lib/logoGround). The server draws the page's mode, as it always did, and
 * the browser reads the footer's own colour; the pictures are lazy and at the
 * foot of the page, so the right one is chosen before a shopper gets there.
 */
export function GroundedZimosLogo({ height }: { height: number }) {
  const [box, setBox] = useState<HTMLElement | null>(null);

  // What repaints a footer under the logo: the light/dark buttons, and the website editor's unsaved colours.
  const watch = useCallback(
    (changed: () => void) => {
      const seen = new MutationObserver(changed);
      for (let at = box; at; at = at.parentElement) seen.observe(at, { attributes: true });
      return () => seen.disconnect();
    },
    [box]
  );
  const surface = useSyncExternalStore(
    watch,
    () => logoSurfaceAt(box),
    () => "auto" as const
  );

  return (
    <span ref={setBox} className="inline-flex">
      <ZimosLogo height={height} loading="lazy" surface={surface} />
    </span>
  );
}
