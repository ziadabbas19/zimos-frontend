"use client";

import { lazy, Suspense, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { HELPER_WORDS } from "@/content/helper";
import { useI18n } from "@/i18n/provider";
import { isSignedUpPage } from "@/lib/urls";

const load = () => import("./helper-panel");
const HelperPanel = lazy(() => load().then((m) => ({ default: m.HelperPanel })));

/**
 * The dashboard's assistant, out on the site (the owner, 2026-12-29): his
 * button in the corner of every page, and behind it a small window with the
 * questions visitors ask before they sign up. His answers are written ones
 * (content/helper.ts), read in the browser: he asks no server, and says so
 * and points at the contact page when he has none. The window and its answers
 * are fetched when the button is pointed at or pressed, never with the page.
 */
export function Helper() {
  const { locale } = useI18n();
  const words = HELPER_WORDS[locale];
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Kept once opened, so the talk is still there.
  const [opened, setOpened] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  // Not a page anyone reads (app/[locale]/signed-up).
  if (isSignedUpPage(pathname ?? "")) return null;

  return (
    <div className="lz-helper">
      <button
        ref={button}
        type="button"
        className="lz-helper__open"
        aria-label={words.open}
        aria-expanded={open}
        title={words.open}
        onPointerEnter={load}
        onFocus={load}
        onClick={() => {
          setOpened(true);
          setOpen((v) => !v);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing, the same at every size */}
        <img src="/brand/zimos-assistant.svg" alt="" width={52} height={56} />
      </button>
      {opened ? (
        <Suspense>
          <HelperPanel
            open={open}
            onClose={() => {
              setOpen(false);
              button.current?.focus();
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
