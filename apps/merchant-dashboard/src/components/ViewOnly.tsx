import type { ReactNode } from "react";
import { Alert } from "@store-builder/ui";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { note: "View only: your role can't change this. Ask the store owner if it needs changing." },
  ar: { note: "للعرض فقط: دورك لا يسمح بتغيير هذا. اطلب من مالك المتجر إذا احتاج إلى تعديل." },
} satisfies Messages;

/** A form this member may read but not save: as it is when `may`, else a note above it and every control in it off. */
export function ViewOnly({ may, children }: { may: boolean; children: ReactNode }) {
  const t = useT(STRINGS);
  if (may) return children;
  return (
    <>
      <Alert className="mb-4">{t.note}</Alert>
      <fieldset disabled className="min-w-0">
        {children}
      </fieldset>
    </>
  );
}
