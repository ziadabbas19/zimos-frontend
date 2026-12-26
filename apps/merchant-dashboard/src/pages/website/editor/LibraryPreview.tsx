import { useEffect, useState } from "react";
import type { PageSection } from "@store-builder/api-client";
import { StorefrontPreview } from "@/components/StorefrontPreview";
import type { PreviewTheme } from "@/lib/previewBridge";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import type { BlockPreset } from "./blocks";
import { editorUi, useEditorLocale } from "./editorLocale";
import { createStoreSection } from "./library/storeSection";
import { leftUi } from "./library/strings";

/**
 * The library's live preview: the pointed-at section alone, drawn by the
 * storefront with the store's own products, in the look the editor has now.
 */
export function LibraryPreview({
  preset,
  theme,
  language,
  className,
}: {
  preset: BlockPreset;
  theme?: PreviewTheme | null;
  /** The store's language; the editor's own where there is no store to ask. */
  language?: "ar" | "en";
  className?: string;
}) {
  const locale = useEditorLocale();
  const ui = editorUi(locale);
  const t = leftUi(locale);
  const workspaceId = useWorkspaceId();
  const [tree, setTree] = useState<{ sections: PageSection[] }>({ sections: [] });
  useEffect(() => {
    let live = true;
    void createStoreSection(preset, language ?? locale).then((section) => {
      if (live) setTree({ sections: [section] });
    });
    return () => {
      live = false;
    };
  }, [preset, language, locale]);
  return (
    <div data-slot="library-preview" className={className}>
      <StorefrontPreview
        workspaceId={workspaceId}
        tree={tree}
        theme={theme}
        device="phone"
        fit
        chrome="none"
        className="h-full bg-transparent"
        labels={{
          title: t.livePreview,
          hint: "",
          refresh: ui.previewRefresh,
          desktop: ui.previewDesktop,
          mobile: ui.previewMobile,
          close: ui.previewClose,
          frameTitle: t.livePreview,
        }}
      />
    </div>
  );
}
