import { useState } from "react";
import { Button } from "@store-builder/ui";
import { IconCheck, IconPlus } from "@/components/icons";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { saveAnalyticsBoard, seedAnalyticsBoard, useAnalyticsBoard } from "@/lib/analyticsBoard";
import { useErrorMessage } from "@/lib/errorMessages";
import { useWorkspaceId } from "@/lib/useWorkspaceId";

const STRINGS = {
  en: { add: "Add to board", on: "On your board", added: "Added to your Analytics page.", removed: "Taken off your Analytics page.", full: "Your board is full. Take a card off it first." },
  ar: { add: "إضافة إلى اللوحة", on: "على لوحتك", added: "أُضيف إلى صفحة التحليلات.", removed: "أُزيل من صفحة التحليلات.", full: "لوحتك ممتلئة. أزل كارتًا منها أولًا." },
} satisfies Messages;

/** Keeps the report on screen as a card of this member's board, or takes it off. Drawn once the board is known. */
export function BoardButton({ id }: { id: string }) {
  const t = useT(STRINGS);
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const workspaceId = useWorkspaceId();
  const { user } = useAuth();
  const { answer } = useAnalyticsBoard(workspaceId, user?.id);
  const [saving, setSaving] = useState(false);
  if (!answer) return null;
  const { shortcuts, max } = answer;
  const on = shortcuts.includes(id);

  async function toggle() {
    if (!on && shortcuts.length >= max) {
      toast.error(t.full);
      return;
    }
    setSaving(true);
    try {
      seedAnalyticsBoard(workspaceId, await saveAnalyticsBoard(workspaceId, on ? shortcuts.filter((card) => card !== id) : [...shortcuts, id]));
      toast.success(on ? t.removed : t.added);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const Icon = on ? IconCheck : IconPlus;
  return (
    <Button variant="outline" size="sm" aria-pressed={on} disabled={saving} onClick={() => void toggle()}>
      <Icon className="size-4" aria-hidden />
      {on ? t.on : t.add}
    </Button>
  );
}
