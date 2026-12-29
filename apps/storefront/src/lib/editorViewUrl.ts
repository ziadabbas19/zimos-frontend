/** How the dashboard's preview is addressed (lib/editorView): apart from it so browser code can read it too. */

export const EDITOR_VIEW_PARAM = "zimos-view";

/** The preview a path draws (`/store/<id>/preview/<token>`), else null. */
export function previewTokenOf(pathname: string): string | null {
  return /^\/store\/[^/]+\/preview\/([^/]+)$/.exec(pathname)?.[1] ?? null;
}
