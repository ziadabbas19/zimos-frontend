"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

const STEP_MS = 4000;

/**
 * `xs_banners` as one row: swiped or scrolled by hand, and, when the merchant
 * asks for it, moving along a picture at a time by itself — never under
 * reduced motion, off screen or in a hidden tab, and never again once the
 * shopper has touched it. The pictures come from the server; the bar
 * underneath says how much of the row is showing.
 */
export function XsBannerRow({ autoplay, children }: { autoplay: boolean; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  // The bar is moved by hand, not by React: a scroll draws nothing again.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const draw = () => {
      const share = el.scrollWidth > 0 ? el.clientWidth / el.scrollWidth : 1;
      const room = el.scrollWidth - el.clientWidth;
      // A right-to-left row scrolls into negative numbers.
      bar.current?.style.setProperty("--xs-share", `${share * 100}%`);
      bar.current?.style.setProperty("--xs-at", `${room > 0 ? (Math.abs(el.scrollLeft) / room) * (1 - share) * 100 : 0}%`);
      bar.current?.toggleAttribute("hidden", room < 2);
    };
    draw();
    const resized = new ResizeObserver(draw);
    resized.observe(el);
    el.addEventListener("scroll", draw, { passive: true });
    return () => {
      resized.disconnect();
      el.removeEventListener("scroll", draw);
    };
  }, []);

  useEffect(() => {
    const el = row.current;
    if (!el || !autoplay || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: number | undefined;
    const move = () => {
      const room = el.scrollWidth - el.clientWidth;
      if (document.hidden || room < 2 || el.matches(":hover, :focus-within")) return;
      const [first, second] = el.children;
      const step = second ? Math.abs(second.getBoundingClientRect().left - first.getBoundingClientRect().left) : el.clientWidth;
      const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
      // Past the last picture it starts again from the first.
      if (Math.abs(el.scrollLeft) >= room - 2) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: sign * step, behavior: "smooth" });
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = undefined;
    };
    const seen = new IntersectionObserver(([entry]) => {
      stop();
      if (entry.isIntersecting) timer = window.setInterval(move, STEP_MS);
    });
    const taken = () => {
      seen.disconnect();
      stop();
    };
    seen.observe(el);
    el.addEventListener("pointerdown", taken);
    el.addEventListener("wheel", taken, { passive: true });
    return () => {
      taken();
      el.removeEventListener("pointerdown", taken);
      el.removeEventListener("wheel", taken);
    };
  }, [autoplay]);

  return (
    <>
      <div ref={row} className="xs-banners__grid" data-layout="slider">
        {children}
      </div>
      <span ref={bar} className="xs-banners__bar" aria-hidden style={{ "--xs-share": "100%", "--xs-at": "0%" } as CSSProperties} />
    </>
  );
}
