"use client";

import { useEffect } from "react";

/**
 * A press that comes before the page can answer it, kept and given back.
 *
 * A store's page is drawn from the server's HTML before its JavaScript has
 * loaded: on a slow phone the buttons are there a second or more before they
 * do anything, and a shopper's first press ("Order now", "Add to cart", a
 * colour) was lost, the second one worked (the Nare store notes, #11). An
 * order form's button was worse: the browser sent the form itself, as a
 * reload with what was typed in the address.
 *
 * So the script below, in the page's own HTML, holds the last press on a
 * button until the page is ready, shows that button as busy, and presses it
 * again once React has taken the page over (EarlyTapsReady). Links are left
 * alone: they work without JavaScript. Should the page never get there, it
 * lets go after a while rather than keep the buttons dead.
 *
 * Busy is a fade and not an attribute: React compares the page with its own
 * before it takes it over, and an attribute it did not write is reported as a
 * mismatch.
 */
export const EARLY_TAPS_SCRIPT = `(function(){try{var w=window,d=document;if(w.__zimosTaps)return;var held=null,busy=null;function free(){if(busy)busy.cancel();busy=null}function hold(e){var t=e.target,b=t&&t.closest?t.closest('button,input[type="submit"],[role="button"]:not(a)'):null;if(!b||b.disabled||b.closest("a"))return;e.preventDefault();e.stopImmediatePropagation();free();held=b;if(b.animate)busy=b.animate({opacity:[1,0.6]},{duration:120,fill:"forwards"})}function go(press){if(w.__zimosTaps.done)return;w.__zimosTaps.done=true;d.removeEventListener("click",hold,true);var b=held;held=null;free();if(b){if(press&&b.isConnected&&!b.disabled)b.click()}}d.addEventListener("click",hold,true);w.__zimosTaps={ready:function(){go(true)},done:false};w.addEventListener("load",function(){setTimeout(function(){go(false)},15000)})}catch(_){}})();`;

declare global {
  interface Window {
    __zimosTaps?: { ready: () => void; done: boolean };
  }
}

/** Says the page is ready: React has taken it over, so a held press can be given back. */
export function EarlyTapsReady() {
  useEffect(() => {
    window.__zimosTaps?.ready();
  }, []);
  return null;
}
