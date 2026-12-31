import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@store-builder/ui";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { ConfirmDialog } from "./ConfirmDialog";
import { overlayTarget } from "./overlayRoot";

const STRINGS = {
  en: { title: "Discard changes?", body: "What you changed here isn't saved yet.", leave: "Discard", stay: "Keep editing" },
  ar: { title: "هل تريد ترك التعديلات؟", body: "ما غيّرته هنا لم يُحفظ بعد.", leave: "ترك التعديلات", stay: "مواصلة التعديل" },
} satisfies Messages;

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Drawn in place of the title row, for a dialog that opens with a mark of its own; `title` still names it. */
  header?: ReactNode;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** A click beside the dialog leaves it open: something typed in it would be lost. */
  holdOpen?: boolean;
  /** Something in it is not saved: Escape and a click beside it ask before it goes. The dialog's own Cancel does not. */
  dirty?: boolean;
}

/** Where the dialog this one was opened from is drawn, or null when there is none. */
const Around = createContext<HTMLElement | null>(null);

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]';

/** What Tab can reach inside the dialog, in order. */
function focusableIn(panel: HTMLElement): HTMLElement[] {
  return [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((node) => node.tabIndex >= 0 && !node.matches(":disabled") && !node.closest("[hidden]"));
}

/** Tab and Shift+Tab go round inside the dialog instead of reaching the page behind it. */
function keepFocusInside(event: ReactKeyboardEvent<HTMLDivElement>) {
  if (event.key !== "Tab") return;
  const items = focusableIn(event.currentTarget);
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  const current = document.activeElement;
  if (event.shiftKey && (current === first || current === event.currentTarget)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && current === last) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Drawn in the layout's overlay root (overlayRoot.tsx), not where it is used:
 * a bar, panel or dialog around it with backdrop-filter or a transform would
 * otherwise hold the fixed backdrop to its own box and cut the dialog off.
 * The target is picked once per instance, on first open, so the dialog's
 * content is never remounted under the merchant. A dialog opened from another
 * uses the same target: a dialog that opens with the page is drawn in <body>,
 * above the overlay root, and would cover the second one. Focus moves into the
 * dialog when it opens, stays there, and goes back where it was when it closes.
 * Of two dialogs one over the other, Escape closes the one on top.
 */
export function Modal({ open, onClose, title, header, description, children, footer, className, holdOpen = false, dirty = false }: ModalProps) {
  const [asking, setAsking] = useState(false);
  const around = useContext(Around);
  const target = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  // Read while rendering: by the time an effect runs, a field with autoFocus has taken the focus.
  const focused = () => {
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Opened from a menu: the menu is about to go, its button is where the focus comes back to.
    return active?.closest('[role="menu"]') ? (document.querySelector<HTMLElement>('[aria-haspopup="menu"][aria-expanded="true"]') ?? active) : active;
  };
  const [opener, setOpener] = useState(() => (open ? focused() : null));
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    setAsking(false);
    if (open) setOpener(focused());
  }
  useEffect(() => {
    if (!open) return;
    const node = panel.current;
    if (node && !node.contains(document.activeElement)) (focusableIn(node)[0] ?? node).focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [open, opener]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (dialogs[dialogs.length - 1] !== panel.current) return;
      // Closed at once, it would leave the dialog under it on top for the same key press.
      e.stopImmediatePropagation();
      if (dirty) setAsking(true);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, dirty]);

  if (!open) return null;
  target.current ??= around ?? overlayTarget();

  const dialog = createPortal(
    <div
      className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-scrim p-4 py-12"
      onMouseDown={holdOpen ? undefined : dirty ? () => setAsking(true) : onClose}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
        className={cn(
          "zimos-glass glass-dialog w-full max-w-lg rounded-[1.25rem] outline-none",
          className
        )}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {header ?? (
          <div className="border-b border-line px-4 py-3">
            <h2 className="font-display text-[17px] leading-6 font-bold text-ink">{title}</h2>
            {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
          </div>
        )}
        <div className="p-4">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    target.current
  );
  return (
    <Around.Provider value={target.current}>
      {dialog}
      {dirty && (
        <AskDiscard
          open={asking}
          onStay={() => setAsking(false)}
          onLeave={() => {
            setAsking(false);
            onClose();
          }}
        />
      )}
    </Around.Provider>
  );
}

function AskDiscard({ open, onStay, onLeave }: { open: boolean; onStay: () => void; onLeave: () => void }) {
  const t = useT(STRINGS);
  return <ConfirmDialog open={open} title={t.title} description={t.body} confirmLabel={t.leave} cancelLabel={t.stay} destructive onCancel={onStay} onConfirm={onLeave} />;
}
