import { useCallback } from "react";
import { useToast } from "@/components/Toast";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { copyText } from "@/lib/clipboard";

const STRINGS = {
  en: { failed: "We couldn't copy that. Try again." },
  ar: { failed: "تعذّر النسخ. حاول مرة أخرى." },
} satisfies Messages;

// The copy itself is lib/clipboard's, with every other copy of the dashboard.
export { copyText } from "@/lib/clipboard";

/** Copy, and say so: `done` in a toast when it worked, one shared sentence when it did not. */
export function useCopy(): (value: string, done: string) => void {
  const toast = useToast();
  const t = useT(STRINGS);
  return useCallback(
    (value: string, done: string) => {
      void copyText(value).then((ok) => {
        if (ok) toast.success(done);
        else toast.error(t.failed);
      });
    },
    [toast, t]
  );
}
