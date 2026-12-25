import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cn } from "@store-builder/ui";
import { overlayTarget } from "./overlayRoot";

const GAP = 4;
const MARGIN = 8;

/**
 * A menu anchored to a button, drawn in the overlay root so no bar or panel
 * around the button can clip it or hold it under the next pane. It opens
 * below the button (above when there is more room there), lines up with the
 * button's end edge (start edge with align="start"), stays inside the window, and over
 * the page rather than the side menu when its button is on the page, and scrolls inside
 * itself when the window is short. A click outside or Escape closes it.
 * `matchWidth` makes it as wide as the anchor; `layerClassName` lifts it over
 * a higher layer (the phone navigation drawer is z-50); `surfaceClassName`
 * replaces the default card look.
 */
const SURFACE = "rounded-2xl border border-line bg-paper-raised shadow-lg";

export function Popover({
  open,
  onClose,
  anchorRef,
  closeLabel,
  align = "end",
  matchWidth = false,
  layerClassName = "z-40",
  surfaceClassName = SURFACE,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  closeLabel: string;
  align?: "start" | "end";
  matchWidth?: boolean;
  layerClassName?: string;
  surfaceClassName?: string;
  className?: string;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [style, setStyle] = useState<CSSProperties>({ visibility: "hidden" });

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = anchorRef.current;
      const panel = panelRef.current;
      if (!anchor || !panel) return;
      const a = anchor.getBoundingClientRect();
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(matchWidth ? a.width : panel.offsetWidth, vw - 2 * MARGIN);
      const rtl = getComputedStyle(anchor).direction === "rtl";
      const ideal = (align === "start") !== rtl ? a.left : a.right - width;
      // The page's own column, as long as it is wide enough to hold the menu.
      const page = anchor.closest("main")?.getBoundingClientRect();
      const inPage = page && page.width - 2 * MARGIN >= width;
      const from = Math.max(MARGIN, inPage ? page.left + MARGIN : 0);
      const to = Math.min(vw - MARGIN, inPage ? page.right - MARGIN : vw);
      const left = Math.max(from, Math.min(ideal, to - width));
      const below = vh - a.bottom - GAP - MARGIN;
      const above = a.top - GAP - MARGIN;
      const up = below < Math.min(panel.scrollHeight, 240) && above > below;
      setStyle({
        left,
        ...(matchWidth ? { width } : {}),
        maxWidth: vw - 2 * MARGIN,
        maxHeight: Math.max(120, up ? above : below),
        ...(up ? { bottom: vh - a.top + GAP } : { top: a.bottom + GAP }),
      });
    };
    place();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, anchorRef, align, matchWidth]);

  if (!open) return null;
  return createPortal(
    <>
      <button type="button" aria-label={closeLabel} className={cn("fixed inset-0 cursor-default", layerClassName)} onClick={onClose} />
      <div
        ref={panelRef}
        data-popover=""
        style={style}
        className={cn("fixed overflow-y-auto", layerClassName, surfaceClassName, className)}
      >
        {children}
      </div>
    </>,
    overlayTarget()
  );
}
