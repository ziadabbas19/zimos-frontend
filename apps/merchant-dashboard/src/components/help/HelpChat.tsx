import { lazy, Suspense, useCallback, useState } from "react";
import { useLocation } from "react-router-dom";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { ASSISTANT_ENABLED } from "@/lib/features";
import { AssistantMark } from "./AssistantMark";

const STRINGS = {
  en: {
    open: "Zimos assistant",
    openHint: "Your store's numbers, and how to do anything here",
    openHintSmart: "Ask about your store or the dashboard",
  },
  ar: {
    open: "مساعد زيموس",
    openHint: "أرقام متجرك، وكيف تفعل أي شيء هنا",
    openHintSmart: "اسأل عن متجرك أو عن لوحة التحكم",
  },
} satisfies Messages;

const loadPanel = () => import("./HelpPanel");
const HelpPanel = lazy(() => loadPanel().then((m) => ({ default: m.HelpPanel })));

// A failed early load is not an error: opening it tries again.
const warm = () => void loadPanel().catch(() => {});

/** The editors fill the screen with their own panels: the assistant's button stays out of their way. */
function hiddenOn(pathname: string): boolean {
  return /\/edit$/.test(pathname) || /^\/funnels\/[^/]+/.test(pathname);
}

/**
 * The help assistant's button, in the corner of every dashboard page. The
 * conversation behind it (HelpPanel.tsx) carries every written answer in both
 * languages, more than most pages weigh, so it is loaded when the button is
 * pointed at or opened, never with the page.
 */
export function HelpChat() {
  const t = useT(STRINGS);
  const { currentWorkspace } = useWorkspace();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const smart = ASSISTANT_ENABLED && Boolean(currentWorkspace?.id);

  const button = (
    <button
      type="button"
      onClick={() => {
        setOpened(true);
        setOpen(true);
      }}
      onPointerEnter={warm}
      onFocus={warm}
      aria-label={t.open}
      title={smart ? t.openHintSmart : t.openHint}
      data-slot="help-launcher"
      // Over a page's own action on a phone (PageActionBar), never on top of it. Not where he is on the page himself (HelpHome).
      className="group fixed [body:has([data-slot=help-home])_&]:hidden end-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[36] flex max-md:[body:has([data-page-action])_&]:bottom-[calc(9rem+env(safe-area-inset-bottom))] cursor-pointer items-center justify-center rounded-3xl drop-shadow-[0_6px_10px_rgb(10_42_128/0.28)] transition-[scale] duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-95 motion-reduce:transition-none md:bottom-4 md:end-5"
    >
      <AssistantMark className="h-[72px] w-auto md:h-24" />
    </button>
  );

  return (
    <>
      {!open && !hiddenOn(pathname) && button}
      {opened && (
        <Suspense fallback={open ? button : null}>
          <HelpPanel open={open} onClose={close} />
        </Suspense>
      )}
    </>
  );
}
