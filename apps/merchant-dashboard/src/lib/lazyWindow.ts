import { lazy, useEffect, useState, type ComponentType } from "react";
import { warmUpWhenIdle } from "@/lib/prefetch";

/**
 * A window (a sheet, a wizard) in a file of its own, for a page that opens
 * without it: the page mounts it once it has been asked for (`useAskedFor`),
 * and has its file fetched while the browser is idle (`useWarmWindow`), so the
 * press that opens it finds it already here.
 */
export function lazyWindow<P extends object>(load: () => Promise<ComponentType<P>>) {
  return Object.assign(lazy(() => load().then((component) => ({ default: component }))), { load });
}

/** True from the first time `open` is, and from then on: a window that was opened stays to slide away with what it held. */
export function useAskedFor(open: boolean): boolean {
  const [asked, setAsked] = useState(open);
  if (open && !asked) setAsked(true);
  return asked || open;
}

/** Fetches the windows' files once the page is up and the browser idle (lib/prefetch: not on a slow or saving connection). */
export function useWarmWindow(...windows: Array<{ load: () => Promise<unknown> }>): void {
  useEffect(() => {
    warmUpWhenIdle(windows.map((w) => w.load));
    // The windows are module constants.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
