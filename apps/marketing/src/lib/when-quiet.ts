const PRESSES = ["scroll", "pointerdown", "keydown", "touchstart"] as const;

/**
 * Runs once: when the page has loaded and the browser is idle, or at the
 * visitor's first scroll, touch or key if that is sooner. What the opening
 * does not need waits for it, so a phone draws the first words and the first
 * store with nothing else on its hands. Returns a way to call it off.
 */
export function whenQuiet(run: () => void): () => void {
  let done = false;
  const stop = () => {
    done = true;
    PRESSES.forEach((type) => window.removeEventListener(type, once, true));
    window.removeEventListener("load", idle);
  };
  const once = () => {
    if (done) return;
    stop();
    run();
  };
  const idle = () => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(once, { timeout: 2000 });
    else window.setTimeout(once, 1200);
  };
  PRESSES.forEach((type) => window.addEventListener(type, once, { capture: true, passive: true }));
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
  return stop;
}
