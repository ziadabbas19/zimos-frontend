import { Alert, Button } from "@store-builder/ui";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { text: "Couldn't refresh the list, so this is what was loaded last.", retry: "Try again" },
  ar: { text: "تعذّر تحديث القائمة، وهذا آخر ما تم تحميله.", retry: "حاول مرة أخرى" },
} satisfies Messages;

/** Over rows that stayed on screen when reading them again failed: they are the old ones, and it says so. */
export function RefreshFailed({ list, text }: { list: { data: unknown; error: unknown; refresh: () => Promise<void> }; text?: string }) {
  const t = useT(STRINGS);
  if (list.error == null || list.data === null) return null;
  return (
    <Alert variant="danger" className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <span>{text ?? t.text}</span>
      <Button type="button" size="sm" variant="outline" className="min-h-11 rounded-full px-4" onClick={() => void list.refresh()}>
        {t.retry}
      </Button>
    </Alert>
  );
}
