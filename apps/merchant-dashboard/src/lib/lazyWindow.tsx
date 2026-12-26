import { Component, lazy, useEffect, useState, type ComponentType, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Alert, Button } from "@store-builder/ui";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { warmUpWhenIdle } from "@/lib/prefetch";

const STRINGS = {
  en: { failed: "This couldn't be opened. Check your connection, or reload the page: there may be a newer version of it.", reload: "Reload", close: "Close" },
  ar: { failed: "تعذّر فتح هذا الجزء. تحقق من اتصالك، أو أعد تحميل الصفحة: قد تكون لها نسخة أحدث.", reload: "إعادة التحميل", close: "إغلاق" },
} satisfies Messages;

/** Said in the window's place, over a page that stays as it is with what was typed in it. */
function WindowFailed({ onClose }: { onClose: () => void }) {
  const t = useT(STRINGS);
  return createPortal(
    <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <Alert variant="danger" className="flex w-full max-w-md flex-col gap-3 shadow-lg">
        <span>{t.failed}</span>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => window.location.reload()}>
            {t.reload}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>
            {t.close}
          </Button>
        </div>
      </Alert>
    </div>,
    document.body
  );
}

interface BoundaryProps {
  asked: boolean;
  onClose: () => void;
  onFail: () => void;
  onRetry: () => void;
  children: ReactNode;
}

class WindowBoundary extends Component<BoundaryProps, { failed: boolean; closed: boolean }> {
  state = { failed: false, closed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  // Asked for again after it failed: that is the other try.
  componentDidUpdate(before: BoundaryProps) {
    if (!this.state.failed || !this.props.asked || before.asked) return;
    this.props.onRetry();
    this.setState({ failed: false, closed: false });
  }

  close = () => {
    this.setState({ closed: true });
    this.props.onClose();
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return this.props.asked && !this.state.closed ? <WindowFailed onClose={this.close} /> : null;
  }
}

/** What the windows here are closed with; one that is part of an open sheet has none of them. */
interface Closable {
  open?: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
}

/**
 * A window (a sheet, a wizard) in a file of its own, for a page that opens
 * without it: the page mounts it once it has been asked for (`useAskedFor`),
 * and has its file fetched while the browser is idle (`useWarmWindow`), so the
 * press that opens it finds it already here.
 *
 * A file that does not come (the connection dropped, or a release replaced it
 * while the tab was open) costs the window alone, never the page it is on, and
 * the next opening asks for it again. `asked` tells an open one from a closed
 * one, for a window that has no `open`.
 *
 * A section of a page that shows one at a time (settings, store settings) is
 * the same: it has no `open`, and is asked for as long as it is drawn.
 */
export function lazyWindow<P extends object>(
  load: () => Promise<ComponentType<P>>,
  asked: (props: P) => boolean = (props) => (props as Closable).open !== false
) {
  // React keeps what a lazy component answered, a failure included: another try is another one.
  const make = () => lazy(() => load().then((component) => ({ default: component as ComponentType<object> })));
  let current = make();
  function LazyWindow(props: P) {
    const [Loaded, setLoaded] = useState(() => current);
    const { onClose, onOpenChange } = props as Closable;
    return (
      <WindowBoundary
        asked={asked(props)}
        onClose={() => {
          onClose?.();
          onOpenChange?.(false);
        }}
        onFail={() => {
          if (current === Loaded) current = make();
        }}
        onRetry={() => setLoaded(() => current)}
      >
        <Loaded {...props} />
      </WindowBoundary>
    );
  }
  return Object.assign(LazyWindow, { load });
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
