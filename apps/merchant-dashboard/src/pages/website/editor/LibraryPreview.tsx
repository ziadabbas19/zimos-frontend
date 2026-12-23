import { useMemo } from "react";
import { StorefrontPreview } from "@/components/StorefrontPreview";
import type { PreviewTheme } from "@/lib/previewBridge";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { createSection, type BlockPreset } from "./blocks";
import { editorUi, useEditorLocale } from "./editorLocale";
import { leftUi } from "./library/strings";

/**
 * The library's live preview: the pointed-at section alone, drawn by the
 * storefront with the store's own products, in the look the editor has now.
 */
export function LibraryPreview({ preset, theme, className }: { preset: BlockPreset; theme?: PreviewTheme | null; className?: string }) {
  const locale = useEditorLocale();
  const ui = editorUi(locale);
  const t = leftUi(locale);
  const workspaceId = useWorkspaceId();
  const tree = useMemo(() => ({ sections: [createSection(preset, locale)] }), [preset, locale]);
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
