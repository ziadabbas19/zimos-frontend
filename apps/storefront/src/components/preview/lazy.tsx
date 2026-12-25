"use client";

import dynamic from "next/dynamic";

/**
 * The website editor's bridge, in a chunk of its own: the store's layout draws
 * it only inside the editor's frame (lib/editorView), and a shopper's page
 * downloads none of its code.
 */
export const PreviewBridge = dynamic(() => import("./PreviewBridge").then((m) => m.PreviewBridge));
