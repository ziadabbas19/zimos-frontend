import { useState } from "react";
import { Button, ZLoaderHold } from "@store-builder/ui";
import { useToast } from "@/components/Toast";
import { useT } from "@/i18n/LocaleContext";
import { SHELL_STRINGS } from "./shellStrings";
import type { EditorDocument } from "./useEditorDocument";

/**
 * The page or the look has a newer version, saved from another tab or by an
 * assistant, and the merchant's own is still on the canvas. Both are kept
 * until they choose; nothing is saved meanwhile. The code of an "HTML code"
 * section is chosen in its own field, so for that one this only says where.
 * `words`: another editor's own way of saying it (the funnel's).
 */
export function ChangedElsewhere({
  doc,
  words,
}: {
  doc: Pick<EditorDocument, "changedPage" | "changedLook" | "changedCode" | "takeNewer" | "keepMine">;
  words?: Partial<Record<"changedPage" | "changedTaken" | "changedKept", string>>;
}) {
  const t = { ...useT(SHELL_STRINGS), ...words };
  const toast = useToast();
  const [busy, setBusy] = useState<"newer" | "mine" | null>(null);
  const chosen = doc.changedPage || doc.changedLook;
  if (!chosen && !doc.changedCode) return null;

  async function choose(which: "newer" | "mine") {
    setBusy(which);
    try {
      if (which === "newer") {
        await doc.takeNewer();
        if (t.changedTaken) toast.success(t.changedTaken);
      } else if ((await doc.keepMine()) && t.changedKept) toast.success(t.changedKept);
    } catch {
      toast.error(t.changedFailed);
    }
    setBusy(null);
  }

  return (
    <div
      role="alert"
      data-slot="editor-alert"
      className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-line bg-accent-soft px-3 py-2"
    >
      <p className="min-w-0 flex-1 basis-56 text-sm text-ink">
        <span className="font-medium">{doc.changedPage ? t.changedPage : doc.changedLook ? t.changedLook : t.changedCode}</span>{" "}
        {chosen ? t.changedChoose : t.changedCodeWhere}
      </p>
      {chosen && (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" className="rounded-full px-3" disabled={busy !== null} onClick={() => void choose("mine")}>
            {busy === "mine" ? <ZLoaderHold label={t.changedMine}>{t.changedMine}</ZLoaderHold> : t.changedMine}
          </Button>
          <Button type="button" size="sm" className="rounded-full px-3" disabled={busy !== null} onClick={() => void choose("newer")}>
            {busy === "newer" ? <ZLoaderHold label={t.changedNewer}>{t.changedNewer}</ZLoaderHold> : t.changedNewer}
          </Button>
        </div>
      )}
    </div>
  );
}
