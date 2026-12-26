import { useId, useState, type FormEvent } from "react";
import type { Website } from "@store-builder/api-client";
import { Alert, Button, ZLoaderHold } from "@store-builder/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { TextField } from "@/components/Field";
import { Modal } from "@/components/Modal";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { useErrorMessage } from "@/lib/errorMessages";
import { copyNameOf } from "./copyNames";

const STRINGS = {
  en: {
    saveTitle: "Save a copy of your store",
    saveHint: "Keeps the pages, colours, header and footer as they are now. Products and orders are not part of it.",
    renameTitle: "Rename the copy",
    name: "Copy name",
    nameHint: "Only you see it.",
    save: "Save the copy",
    rename: "Save the name",
    working: "Saving…",
    cancel: "Cancel",
    limit: "You have reached the most copies a store can keep. Delete one you no longer need.",
    blocksLimit: "Your store has reached the most HTML blocks it can keep, and a copy needs its own. Remove the ones you no longer need.",
    publishTitle: "Put “{name}” live?",
    publish: "Put it live",
    publishing: "Publishing…",
    publishBody: "Shoppers see it at once, in place of your store as it is now.",
    publishEdits:
      "It was live before, and goes live as it is now, with anything edited since. To bring back exactly what shoppers saw, open it and use Published versions.",
    publishKept: "Your current store is kept here with the copies, so you can put it back any time.",
    deleteTitle: "Delete “{name}”?",
    delete: "Delete the copy",
    deleting: "Deleting…",
    deleteBody: "The copy and its pages are deleted for good. Your live store is not touched.",
  },
  ar: {
    saveTitle: "حفظ نسخة من متجرك",
    saveHint: "تحفظ الصفحات والألوان والرأس والتذييل كما هي الآن. المنتجات والطلبات ليست جزءًا منها.",
    renameTitle: "تغيير اسم النسخة",
    name: "اسم النسخة",
    nameHint: "لا يراه غيرك.",
    save: "حفظ النسخة",
    rename: "حفظ الاسم",
    working: "جارٍ الحفظ…",
    cancel: "إلغاء",
    limit: "وصلت إلى أقصى عدد من النسخ. احذف نسخة لم تعد تحتاجها.",
    blocksLimit: "وصل متجرك إلى أقصى عدد من أقسام HTML، والنسخة تحتاج إلى أقسامها الخاصة. احذف ما لم تعد تحتاجه.",
    publishTitle: "نشر «{name}»؟",
    publish: "نشر النسخة",
    publishing: "جارٍ النشر…",
    publishBody: "سيراها العملاء فورًا مكان شكل متجرك الحالي.",
    publishEdits:
      "كانت منشورة من قبل، وستُنشر كما هي الآن بكل ما عُدّل فيها بعدها. لإرجاع ما رآه العملاء بالضبط، افتحها واستخدم «النسخ المنشورة».",
    publishKept: "ويُحفظ متجرك الحالي هنا مع النسخ، فتستطيع إرجاعه في أي وقت.",
    deleteTitle: "حذف «{name}»؟",
    delete: "حذف النسخة",
    deleting: "جارٍ الحذف…",
    deleteBody: "ستُحذف النسخة وصفحاتها نهائيًا. متجرك المنشور لا يتأثر.",
  },
} satisfies Messages;

/** Asks for the copy's name: a new copy, or one that is being renamed. Mounted for as long as it is open. */
export function CopyNameDialog({
  mode,
  initial,
  onClose,
  onSave,
}: {
  mode: "save" | "rename";
  initial: string;
  onClose: () => void;
  onSave: (name: string) => Promise<void>;
}) {
  const t = useT(STRINGS);
  const errorMessage = useErrorMessage();
  const formId = useId();
  const [name, setName] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving || !name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(name.trim());
    } catch (err) {
      setError(errorMessage(err, { STORE_COPIES_LIMIT: t.limit, HTML_BLOCKS_LIMIT: t.blocksLimit }));
      setSaving(false);
    }
  }

  const label = mode === "save" ? t.save : t.rename;
  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      title={mode === "save" ? t.saveTitle : t.renameTitle}
      description={mode === "save" ? t.saveHint : undefined}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t.cancel}
          </Button>
          <Button type="submit" form={formId} disabled={saving || !name.trim()}>
            {saving ? <ZLoaderHold label={t.working}>{label}</ZLoaderHold> : label}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-3">
        {error && <Alert variant="danger">{error}</Alert>}
        <TextField
          label={t.name}
          hint={t.nameHint}
          value={name}
          maxLength={200}
          disabled={saving}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setName(e.target.value)}
        />
      </form>
    </Modal>
  );
}

/** Publishing a copy changes what shoppers see at once, so it is asked about, and says that nothing is lost. */
export function PublishCopyDialog({ site, onClose, onPublish }: { site: Website | null; onClose: () => void; onPublish: (site: Website) => Promise<void> }) {
  const t = useT(STRINGS);
  return (
    <ConfirmDialog
      open={site !== null}
      title={fmt(t.publishTitle, { name: site ? copyNameOf(site) : "" })}
      confirmLabel={t.publish}
      busyLabel={t.publishing}
      cancelLabel={t.cancel}
      onCancel={onClose}
      onConfirm={() => (site ? onPublish(site) : undefined)}
    >
      <p className="text-sm leading-6 text-ink-soft">
        {t.publishBody} {t.publishKept}
      </p>
      {site?.publishedRevisionId && <p className="mt-2 text-sm leading-6 text-ink-soft">{t.publishEdits}</p>}
    </ConfirmDialog>
  );
}

export function DeleteCopyDialog({ site, onClose, onDelete }: { site: Website | null; onClose: () => void; onDelete: (site: Website) => Promise<void> }) {
  const t = useT(STRINGS);
  return (
    <ConfirmDialog
      open={site !== null}
      title={fmt(t.deleteTitle, { name: site ? copyNameOf(site) : "" })}
      confirmLabel={t.delete}
      busyLabel={t.deleting}
      cancelLabel={t.cancel}
      destructive
      onCancel={onClose}
      onConfirm={() => (site ? onDelete(site) : undefined)}
    >
      <p className="text-sm leading-6 text-ink-soft">{t.deleteBody}</p>
    </ConfirmDialog>
  );
}
