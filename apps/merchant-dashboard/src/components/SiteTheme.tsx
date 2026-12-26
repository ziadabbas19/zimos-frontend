import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { DEVICE_DARK, followSiteTheme } from "@/lib/siteTheme";

/**
 * Keeps the sign-in screens in the marketing site's theme while moving
 * between pages: taken on the way into one, let go on the way out, in the same
 * frame as the page itself (lib/siteTheme.ts). Also follows the device when it
 * goes from light to dark with the dashboard open. Draws nothing.
 */
export function SiteTheme() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const follow = () => followSiteTheme(pathname);
    follow();
    const device = window.matchMedia(DEVICE_DARK);
    device.addEventListener("change", follow);
    return () => device.removeEventListener("change", follow);
  }, [pathname]);
  return null;
}
