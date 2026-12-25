"use client";

import type { ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";

/**
 * What opens over the page by itself — the exit popup, the sales notifications,
 * the email signup popup — is for shoppers: over the website editor's canvas it
 * would cover the page the merchant is working on. The canvas is the preview
 * page (`/preview/…`, a segment only the browser side knows here) or one of the
 * store's own pages in the editor's view (`inEditor`, lib/editorView).
 */
export function ShopperOnly({ inEditor, children }: { inEditor: boolean; children: ReactNode }) {
  const segment = useSelectedLayoutSegment();
  return inEditor || segment === "preview" ? null : children;
}
