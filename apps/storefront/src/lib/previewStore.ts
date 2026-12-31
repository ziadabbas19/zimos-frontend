import type { PageTree } from "@store-builder/api-client";
import type { ColorMode, PreviewTheme } from "./brandTheme";
import type { Locale } from "./i18n";
import type { PreviewReport } from "./previewReport";
import type { SampleStore } from "./sampleStore";
import type { ShellOverride } from "./storeShell";

/**
 * Draft page trees posted by the dashboard's live preview, held briefly in
 * memory so the preview page can render them with the real storefront
 * components. Nothing here is ever served to shoppers: a tree is only
 * reachable through its random token, and only for the workspace it was
 * posted for.
 *
 * Kept on `globalThis` because a route handler and a page can load separate
 * copies of this module (notably in `next dev`), and both must see one Map.
 * This is per process: a deployment with several storefront instances needs a
 * shared store here instead.
 */

/**
 * What the website editor sends besides the tree, so its preview can serve as
 * the editing canvas. A plain preview (the funnel builder, the template
 * gallery) sends none of it and renders exactly as before.
 */
export interface PreviewOptions {
  /** Draw the click-to-select section outlines (components/preview/PreviewBridge). */
  editable: boolean;
  /** The dashboard window framing the preview, the only origin the bridge talks to. */
  parentOrigin: string | null;
  /** The editor's unsaved store look, laid over the saved one. */
  theme: PreviewTheme | null;
  /** The editor's unsaved header/footer settings (lib/StoreShellContext), if any. */
  shell?: ShellOverride | null;
  /**
   * Light or dark, as the editor's (or the theme gallery's) own switch asks
   * for it. Null leaves the preview on the shopper's stored or system choice.
   */
  colorMode?: ColorMode | null;
  /**
   * The language the dashboard asked to see the store in. It wins over the
   * language cookie, which is what whoever is at this browser last chose as a
   * shopper and says nothing about the store.
   */
  locale?: Locale | null;
  /**
   * One of the store's own pages to show instead of the posted tree ("/cart",
   * "/products/<slug>"…): the frame goes to that page in the unsaved look (lib/editorView.ts).
   */
  storePath?: string | null;
  /** The products to draw the page with instead of the store's own: a template shown as it was made (lib/sampleStore). */
  sample?: SampleStore | null;
  /** The dashboard page to tell when the preview is painted, and whether it wants a still of it (lib/previewReport). */
  report?: PreviewReport | null;
}

export interface PreviewEntry {
  workspaceId: string;
  tree: PageTree;
  expiresAt: number;
  options?: PreviewOptions;
}

const TTL_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 200;

type Store = Map<string, PreviewEntry>;
const holder = globalThis as typeof globalThis & { __storefrontPreviewStore?: Store };

function store(): Store {
  holder.__storefrontPreviewStore ??= new Map();
  return holder.__storefrontPreviewStore;
}

function sweep(now: number) {
  const entries = store();
  for (const [token, entry] of entries) {
    if (entry.expiresAt <= now) entries.delete(token);
  }
  // Map iteration is insertion order, so the first key is the oldest.
  while (entries.size > MAX_ENTRIES) {
    const oldest = entries.keys().next().value;
    if (oldest === undefined) break;
    entries.delete(oldest);
  }
}

/** The workspace a live token belongs to, or null when the token is free. */
export function previewOwner(token: string): string | null {
  const entry = store().get(token);
  return entry && entry.expiresAt > Date.now() ? entry.workspaceId : null;
}

export function putPreview(
  token: string,
  workspaceId: string,
  tree: PageTree,
  options?: PreviewOptions
): void {
  const now = Date.now();
  const entries = store();
  // Re-insert so a refreshed preview counts as the newest entry.
  entries.delete(token);
  entries.set(token, { workspaceId, tree, expiresAt: now + TTL_MS, ...(options ? { options } : {}) });
  sweep(now);
}

/** The language a live token was posted with (lib/editorView postedLocale), whichever store it is for. */
export function previewLocale(token: string): Locale | null {
  const entry = store().get(token);
  return entry && entry.expiresAt > Date.now() ? (entry.options?.locale ?? null) : null;
}

/** The products a live token was posted with; null for a preview of the store's own. */
export function previewSample(token: string): SampleStore | null {
  const entry = store().get(token);
  return entry && entry.expiresAt > Date.now() ? (entry.options?.sample ?? null) : null;
}

export function getPreview(token: string, workspaceId: string): PreviewEntry | null {
  const entry = store().get(token);
  if (!entry || entry.workspaceId !== workspaceId || entry.expiresAt <= Date.now()) return null;
  return entry;
}
