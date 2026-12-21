import { useEffect } from "react";
import { cn } from "@store-builder/ui";
import { IconPin } from "@/components/icons";
import { useToast } from "@/components/Toast";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { useErrorMessage } from "@/lib/errorMessages";
import { readReportPins, savePins, useReportPins } from "@/lib/reportPins";
import { useWorkspaceId } from "@/lib/useWorkspaceId";

const STRINGS = {
  en: { pin: "Pin {title}", unpin: "Unpin {title}" },
  ar: { pin: "تثبيت {title}", unpin: "إلغاء تثبيت {title}" },
} satisfies Messages;

/** Keeps a report at the top of this member's list, or lets it go. Drawn once their pins are known. */
export function PinButton({ id, title }: { id: string; title: string }) {
  const t = useT(STRINGS);
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const workspaceId = useWorkspaceId();
  const pins = useReportPins(workspaceId);
  useEffect(() => {
    if (!pins) void readReportPins(workspaceId);
    // Once per store: a failed read is asked again on the next visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);
  if (!pins) return null;
  const on = pins.includes(id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={fmt(on ? t.unpin : t.pin, { title })}
      onClick={() => savePins(workspaceId, on ? pins.filter((pin) => pin !== id) : [...pins, id]).catch((error: unknown) => toast.error(errorMessage(error)))}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-[var(--dur-fade)] hover:bg-paper-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
        on ? "text-primary" : "text-ink-soft"
      )}
    >
      <IconPin className={cn("size-4", on && "fill-current")} aria-hidden />
    </button>
  );
}
