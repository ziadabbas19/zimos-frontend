import { lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { cn, ZLoader } from "@store-builder/ui";
import { IconSearch } from "@/components/icons";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { useAskedFor, useWarmWindow } from "@/lib/lazyWindow";
import { nameVisits, visited } from "@/lib/search/visits";

const STRINGS = {
  en: { search: "Search" },
  ar: { search: "بحث" },
} satisfies Messages;

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

// The window, and with it the index of every page, tab and setting (lib/search/siteIndex) and the words of the
// pages it lists: the frame of every page opens without them.
const loadSearch = () =>
  Promise.all([import("@/components/CommandPaletteWindow"), import("@/lib/search/siteIndex")]).then(([window, index]) => {
    nameVisits((pathname, search) => index.entryForLocation(pathname, search)?.id);
    return window;
  });
const warmSearch = () => void loadSearch().catch(() => undefined);
const CommandPaletteWindow = lazy(() => loadSearch().then((m) => ({ default: m.CommandPaletteWindow })));

/**
 * Global search (SPEC §18.6): ⌘K / Ctrl+K from anywhere in the dashboard, or
 * the button in the top bar. What it opens is CommandPaletteWindow.tsx, a file
 * of its own fetched while the browser is idle, when the button is pointed at,
 * or at the latest by the first opening.
 */
export function CommandPalette() {
  const t = useT(STRINGS);
  const { pathname, search } = useLocation();
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const [open, setOpen] = useState(false);
  const needed = useAskedFor(open);
  useWarmWindow({ load: loadSearch });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // By the physical key too, so it works on an Arabic layout.
      if ((e.metaKey || e.ctrlKey) && (e.code === "KeyK" || e.key.toLowerCase() === "k")) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Every place opened, however it was reached, is the first of the recent ones.
  useEffect(() => {
    if (workspaceId) visited(workspaceId, pathname, search);
  }, [workspaceId, pathname, search]);

  return (
    <>
      <button
        type="button"
        data-slot="spotlight-trigger"
        onClick={() => setOpen(true)}
        onPointerEnter={warmSearch}
        onFocus={warmSearch}
        aria-label={t.search}
        aria-keyshortcuts="Control+K Meta+K"
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          "zimos-spotlight-trigger flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-paper-raised text-ink-soft ring-1 ring-line",
          "transition-[background-color,color,box-shadow,translate,scale] duration-[var(--dur-fade)] ease-[var(--ease-out)] motion-reduce:transition-none",
          "hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:active:scale-[0.97]",
          // A round button below lg (36px for a mouse), a search field from lg up.
          "pointer-fine:max-lg:size-9",
          "lg:h-9 lg:w-44 2xl:w-[16.25rem] lg:justify-start lg:gap-2 lg:ps-3 lg:pe-1.5 motion-safe:lg:hover:-translate-y-0.5 lg:pointer-coarse:h-11"
        )}
      >
        <IconSearch className="size-5 shrink-0 lg:size-4" aria-hidden />
        <span className="hidden min-w-0 flex-1 truncate text-start text-sm lg:block">{t.search}</span>
        <kbd
          dir="ltr"
          data-slot="spotlight-keycap"
          className="hidden h-6 shrink-0 items-center rounded-full bg-paper-sunken px-2 font-sans text-[11px] leading-none font-medium text-ink-soft ring-1 ring-line lg:inline-flex"
        >
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>

      {needed && (
        <Suspense fallback={open ? <Waiting onClose={() => setOpen(false)} /> : null}>
          <CommandPaletteWindow open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}

/** The page dimmed at once by the first opening, while the window's file is on its way. */
function Waiting({ onClose }: { onClose: () => void }) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-scrim p-4 pt-[12vh]" onMouseDown={onClose}>
      <ZLoader className="mt-4" />
    </div>,
    document.body
  );
}
