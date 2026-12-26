"use client";

import { useEffect, useRef, useState } from "react";

/** The tallest a block's frame grows, whatever its page says it measures. */
const MAX_HEIGHT = 8000;

/**
 * The frame an HTML block is drawn in (HtmlBlock.tsx). Sandboxed with no
 * same-origin: the merchant's code cannot reach this page, its cookies or
 * its storage, nor the dashboard that previews it. The page inside reports
 * its own height (the small script HtmlBlock.tsx adds), and only a message
 * from this very frame is believed.
 */
export function HtmlBlockFrame({ srcDoc, title }: { srcDoc: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const data = event.data as { zimosHtmlBlock?: unknown } | null;
      const next = typeof data?.zimosHtmlBlock === "number" ? data.zimosHtmlBlock : NaN;
      if (Number.isFinite(next)) setHeight(Math.min(MAX_HEIGHT, Math.max(0, Math.ceil(next))));
    };
    window.addEventListener("message", onMessage);
    // The frame may have loaded, and told its height, before this page listened: ask again.
    frame.current?.contentWindow?.postMessage("zimosHtmlBlock?", "*");
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <iframe
      ref={frame}
      srcDoc={srcDoc}
      title={title}
      loading="lazy"
      onLoad={() => frame.current?.contentWindow?.postMessage("zimosHtmlBlock?", "*")}
      // Its links may open the next page, on a click only; no same-origin, ever.
      sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
      referrerPolicy="no-referrer"
      className="block w-full border-0 bg-transparent"
      style={{ height: height || 160 }}
    />
  );
}
