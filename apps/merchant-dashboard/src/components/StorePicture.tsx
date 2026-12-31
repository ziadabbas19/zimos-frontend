import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { PageTree } from "@store-builder/api-client";
import { TemplateLivePreview } from "@/components/TemplateLivePreview";
import { useElementSize } from "@/components/useElementSize";
import type { PreviewTheme } from "@/lib/previewBridge";
import type { StoreLanguage } from "@/lib/storeLanguage";
import { keepStill, readStill, stillMark, type StoreStill } from "@/lib/storeStills";

/** The same store drawn this recently is not drawn again: coming back from the editor costs nothing. */
const FRESH_MS = 10 * 60_000;

/** A phone's screen or a computer's, as TemplateLivePreview lays them out. */
const SCREEN = { phone: { width: 390, height: (390 * 16) / 9 }, desktop: { width: 1280, height: (1280 * 10) / 16 } };

/**
 * A kept still. Its scripts were taken out and the sandbox would run none, so
 * it is only ever looked at. `allow-same-origin` is for the browser's cache: a
 * frame with no origin would fetch the store's styles and pictures again each time.
 */
function Still({ html, phone }: { html: string; phone: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(ref);
  const screen = phone ? SCREEN.phone : SCREEN.desktop;
  return (
    <div ref={ref} data-slot="store-still" className="absolute inset-0 overflow-hidden">
      <iframe
        srcDoc={html}
        sandbox="allow-same-origin"
        title=""
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute top-0 start-0 origin-top-left border-0 rtl:origin-top-right"
        style={{ width: screen.width, height: screen.height, transform: `scale(${(width || screen.width) / screen.width})` }}
      />
      {/* The same soft end the live card has, so one gives way to the other unseen. */}
      <div className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-paper-raised to-transparent" />
    </div>
  );
}

/**
 * The top of one of the merchant's own stores, filling the box it is put in.
 *
 * It opens on the still kept from the last visit (lib/storeStills), before the
 * store's own pages have even been asked for, and the storefront draws the
 * store again over it when anything it is made of has changed or the still is
 * no longer fresh. Until there is a first still, `sketch` stands in.
 */
export function StorePicture({
  workspaceId,
  picture,
  home: asked,
  madeFrom,
  theme = null,
  locale,
  title,
  phone = false,
  sketch,
}: {
  workspaceId: string;
  /** Names the picture among the store's: `site:<id>`, `copy:<id>`. */
  picture: string;
  /** The page to draw: undefined while it is on its way, null when there is none. */
  home: PageTree | null | undefined;
  /** What else shows in it besides the page: the store's name, logo and look. */
  madeFrom: unknown;
  theme?: PreviewTheme | null;
  locale?: StoreLanguage;
  title: string;
  phone?: boolean;
  sketch: ReactNode;
}) {
  const key = `${workspaceId}:${picture}`;
  // The same tree is the same object: a refresh that changed nothing must not draw the store again.
  const homeJson = asked === undefined ? undefined : JSON.stringify(asked);
  const home = useMemo(() => (homeJson === undefined ? undefined : (JSON.parse(homeJson) as PageTree | null)), [homeJson]);
  const mark = useMemo(() => (home ? stillMark(home, madeFrom, theme, locale) : null), [home, madeFrom, theme, locale]);
  // The still as it was found on opening; undefined until this browser has been asked.
  const [found, setFound] = useState<{ key: string; still: StoreStill | null; fresh: boolean } | null>(null);
  useEffect(() => {
    let left = false;
    void readStill(key).then((still) => {
      if (!left) setFound({ key, still, fresh: still !== null && Date.now() - still.takenAt < FRESH_MS });
    });
    return () => {
      left = true;
    };
  }, [key]);

  const kept = found?.key === key ? found : null;
  const enough = kept?.still != null && kept.fresh && kept.still.madeFrom === mark;

  return (
    <>
      {kept?.still && home !== null ? <Still html={kept.still.html} phone={phone} /> : kept && <div className="absolute inset-0">{sketch}</div>}
      {kept && home !== undefined && !enough && (
        <TemplateLivePreview
          workspaceId={workspaceId}
          templateId={picture}
          page={home}
          theme={theme}
          locale={locale}
          title={title}
          aspect={phone ? "9/16" : "16/10"}
          cardLayout={phone ? "mobile" : "desktop"}
          prompt
          onStill={mark ? (html) => void keepStill(key, html, mark) : undefined}
          fallback={null}
          className="bg-transparent"
        />
      )}
    </>
  );
}
