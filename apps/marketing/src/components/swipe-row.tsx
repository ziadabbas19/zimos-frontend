"use client";

import { useEffect, useRef, useState, type HTMLAttributes } from "react";

/**
 * A row of pictures that stands whole on a computer and is swiped on a phone.
 * Only while it scrolls is it a stop for the keyboard, whose arrows then move
 * it; the CSS decides which of the two it is (home.css).
 */
export function SwipeRow(props: HTMLAttributes<HTMLDivElement>) {
  const row = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const el = row.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setScrolls(el.scrollWidth > el.clientWidth + 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return <div ref={row} role="group" tabIndex={scrolls ? 0 : undefined} {...props} />;
}
