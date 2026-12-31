import { cache } from "react";
import { headers } from "next/headers";
import type { Locale } from "./i18n";
import { getPreview, previewLocale, previewSample, type PreviewOptions } from "./previewStore";
import type { SampleStore } from "./sampleStore";

/**
 * The website editor showing one of the store's own pages — the catalogue, a
 * product, the cart, checkout — in its preview frame, in the look the
 * merchant has not saved yet.
 *
 * The preview route (app/store/[workspaceId]/preview/route.ts) keeps the
 * editor's unsaved look under a token and sends the frame to the real page
 * with `?zimos-view=<token>`; the proxy turns that into a request header
 * (shoppers cannot set it themselves, the proxy drops one that arrives), and
 * every read of the store's settings (lib/storeMeta getStoreState) lays the
 * unsaved look over the saved one for that request only. A shopper's request
 * carries no token and is never touched.
 *
 * The page being edited is drawn at `/preview/<token>`, whose bridge shows the
 * unsaved header and footer itself. Only a look that wears another imported
 * template than the live store needs the server for it: a template taken for a
 * new site is not on the live store until that site is published.
 */

export { EDITOR_VIEW_PARAM, previewTokenOf } from "./editorViewUrl";
export const EDITOR_VIEW_HEADER = "x-zimos-view";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isViewToken(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export interface EditorView {
  token: string;
  options: PreviewOptions;
}

async function requestToken(): Promise<string | null> {
  try {
    const token = (await headers()).get(EDITOR_VIEW_HEADER);
    return isViewToken(token) ? token : null;
  } catch {
    return null;
  }
}

/** The language the dashboard's preview asked this request to be drawn in; null for a shopper. */
export async function postedLocale(): Promise<Locale | null> {
  const token = await requestToken();
  return token ? previewLocale(token) : null;
}

/** The products the dashboard's preview asked this request to be drawn with; null for a shopper. */
export async function postedSample(): Promise<SampleStore | null> {
  const token = await requestToken();
  return token ? previewSample(token) : null;
}

/** What an editor window posted for this request: a live token for this store. */
const getPosted = cache(async (workspaceId: string): Promise<EditorView | null> => {
  const token = await requestToken();
  if (!token) return null;
  const entry = getPreview(token, workspaceId);
  return entry?.options?.parentOrigin ? { token, options: entry.options } : null;
});

/** The editor's view of this request, when it shows one of the store's own pages. */
export async function getEditorView(workspaceId: string): Promise<EditorView | null> {
  const posted = await getPosted(workspaceId);
  return posted?.options.storePath ? posted : null;
}

/** The store's settings as this request draws them: the saved ones, or with the editor's look over them. */
export async function editorSettings<T extends Record<string, unknown> | null | undefined>(workspaceId: string, saved: T): Promise<T | Record<string, unknown>> {
  const posted = await getPosted(workspaceId);
  if (!posted) return saved;
  const worn = posted.options.shell?.xsLook;
  const otherTemplate = worn !== undefined && worn !== (saved?.xsLook || null);
  return posted.options.storePath || otherTemplate ? withEditorLook(saved, posted.options) : saved;
}

/**
 * The store's settings with the editor's unsaved look laid over them: its
 * template, header and footer, its Template look, its shop pages and their words — the
 * same keys a save would write (dashboard storeLook.ts lookToWorkspacePatch).
 */
export function withEditorLook(themeSettings: Record<string, unknown> | null | undefined, options: PreviewOptions): Record<string, unknown> {
  const next: Record<string, unknown> = { ...(themeSettings ?? {}) };
  const shell = options.shell;
  if (!shell) return next;
  const put = (key: string, value: Record<string, unknown> | null | undefined) => {
    if (value === undefined) return;
    if (value === null) delete next[key];
    else next[key] = value;
  };
  put("header", shell.header);
  put("footer", shell.footer);
  put("xsTokens", shell.tokens);
  put("storePages", shell.storePages);
  put("storeWords", shell.storeWords);
  put("fonts", shell.fonts);
  if (shell.phoneBar) {
    next.mobileToolbar = shell.phoneBar.mobileToolbar;
    put("toolbar", shell.phoneBar.toolbar);
  }
  if (shell.xsLook) next.xsLook = shell.xsLook;
  else if (shell.xsLook === null) delete next.xsLook;
  return next;
}
