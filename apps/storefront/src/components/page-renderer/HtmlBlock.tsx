import { ApiError, storeGetHtmlBlock, type PublicHtmlBlock } from "@store-builder/api-client";
import { createServerStorefrontApiClient } from "@/lib/serverApiClient";
import type { Dictionary } from "@/lib/i18n";
import { HtmlBlockFrame } from "./lazy";
import { str, type Props } from "./props";

/**
 * `html_block` — the merchant's own HTML and CSS (SPEC §8.2 "HTML code",
 * §8.4). The page tree only names the block (props.blockId); its code is
 * read from the API (customCode/htmlBlocks.js) and drawn in a sandboxed
 * frame of its own (HtmlBlockFrame), never in this page. On a store page and
 * a funnel step alike. A published page names the version of the code it
 * went live with (props.version); the editor's preview draws the code as it
 * is being edited.
 *
 * A block with no code yet draws nothing for a shopper; in the editor's
 * preview it shows where it stands.
 */
export async function HtmlBlockElement({ props, workspaceId, t, dir, editable }: { props: Props; workspaceId: string; t: Dictionary; dir: "rtl" | "ltr"; editable: boolean }) {
  const blockId = str(props, "blockId").trim();
  let block: PublicHtmlBlock | null = null;
  if (/^[a-z0-9]{8,24}$/.test(blockId)) {
    try {
      const client = await createServerStorefrontApiClient();
      // The editor's preview draws the code being edited; a published page, the version it went live with.
      const copyOf = str(props, "copyOf").trim();
      const version = str(props, "version").trim();
      block = await storeGetHtmlBlock(
        client,
        workspaceId,
        blockId,
        editable ? { draft: true, copyOf: /^[a-z0-9]{8,24}$/.test(copyOf) ? copyOf : undefined } : { version: /^[0-9a-f]{16}$/.test(version) ? version : undefined }
      );
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 404)) throw err;
    }
  }
  if (!block) {
    if (!editable) return null;
    return (
      <div className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-soft">
        <p className="font-semibold text-ink">{t.renderer.htmlBlock}</p>
        <p className="mt-1">{t.renderer.htmlBlockEmpty}</p>
      </div>
    );
  }
  return <HtmlBlockFrame srcDoc={htmlBlockDocument(block, dir)} title={t.renderer.htmlBlock} />;
}

/**
 * The whole page the frame shows: the merchant's CSS in the head, their HTML
 * in the body, links opening in the store's own window, and a few lines that
 * report the page's height to the frame around it: whenever it changes, and
 * whenever that page asks.
 */
export function htmlBlockDocument(block: Pick<PublicHtmlBlock, "html" | "css">, dir: "rtl" | "ltr"): string {
  // A "</style" written in the CSS would end the style early and leave the rest as markup.
  const css = block.css.replace(/<\/style/gi, "<\\/style");
  // The frame may load before the page around it listens, so it also answers when that page asks.
  const report =
    "(function(){var last=-1;function send(again){var h=document.body.offsetHeight;if(again||h!==last){last=h;parent.postMessage({zimosHtmlBlock:h},'*')}}" +
    "addEventListener('load',function(){send()});addEventListener('message',function(e){if(e.source===parent&&e.data==='zimosHtmlBlock?')send(true)});" +
    "if(window.ResizeObserver)new ResizeObserver(function(){send()}).observe(document.body);send()})();";
  return (
    `<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<base target="_top"><style>html,body{margin:0;background:transparent}body{display:flow-root}</style><style>${css}</style></head>` +
    `<body>${block.html}<script>${report}</script></body></html>`
  );
}
