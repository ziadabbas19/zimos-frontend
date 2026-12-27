import { useState, type FormEvent } from "react";
import { Alert, Button } from "@store-builder/ui";
import { catalogRenameOption } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useErrorMessage } from "@/lib/errorMessages";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { Modal } from "@/components/Modal";
import { TextField } from "@/components/Field";

const STRINGS = {
  en: {
    title: "Rename “{name}”",
    hint: "Shoppers see the new words at once. Prices, stock and past orders stay as they are.",
    name: "Option name",
    value: "Instead of “{value}”",
    colours: "These are colours. Call it “{word}”?",
    save: "Save names",
    saving: "Saving…",
    cancel: "Cancel",
  },
  ar: {
    title: "تغيير اسم «{name}»",
    hint: "يظهر الكلام الجديد للعملاء فورًا. الأسعار والمخزون والطلبات السابقة تبقى كما هي.",
    name: "اسم الخيار",
    value: "بدل «{value}»",
    colours: "هذه ألوان. هل تسميه «{word}»؟",
    save: "حفظ الأسماء",
    saving: "جارٍ الحفظ…",
    cancel: "إلغاء",
  },
} satisfies Messages;

const COLOUR =
  /^(?:[اأ](?:حمر|زرق|خضر|صفر|سود|بيض)|اسمر|بيج|رمادي|رصاصي|بني|وردي|بمبي|بنفسجي|موف|برتقالي|كحلي|نبيتي|زيتي|فضي|ذهبي|كافيه|تركواز|red|blue|green|yellow|black|white|beige|gr[ae]y|brown|pink|purple|orange|navy|burgundy|silver|gold)(?:\s|$)/i;

/** Whether most of an option's values are colours while its name says nothing of it. */
export function looksLikeColours(name: string, values: string[]): boolean {
  return !/لون|colou?r/i.test(name) && values.length > 0 && values.filter((value) => COLOUR.test(value.trim())).length * 2 > values.length;
}

/** The word for it in the language the values are written in: shoppers read it, whatever the dashboard speaks. */
export const colourWord = (values: string[]) => (/[\u0621-\u064A]/.test(values.join("")) ? "اللون" : "Colour");

/** The option's name and its values' words, changed everywhere the product uses them. */
export function OptionRenameDialog({
  productId,
  name,
  values,
  onClose,
  onRenamed,
}: {
  productId: string;
  name: string;
  values: string[];
  onClose: () => void;
  onRenamed: () => void;
}) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const [nextName, setNextName] = useState(name);
  const [words, setWords] = useState<Record<string, string>>(() => Object.fromEntries(values.map((value) => [value, value])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // An emptied box keeps the old word.
  const changed = Object.fromEntries(Object.entries(words).flatMap(([from, to]) => (to.trim() && to.trim() !== from ? [[from, to.trim()]] : [])));
  const renamed = nextName.trim() && nextName.trim() !== name ? nextName.trim() : undefined;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!renamed && Object.keys(changed).length === 0) return onClose();
    setBusy(true);
    setError(null);
    try {
      await catalogRenameOption(apiClient, workspaceId, productId, { option: name, name: renamed, values: changed });
      onRenamed();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={() => !busy && onClose()} title={fmt(t.title, { name })}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm leading-6 text-ink-soft">{t.hint}</p>
        {error && <Alert variant="danger">{error}</Alert>}
        <TextField label={t.name} dir="auto" maxLength={100} value={nextName} disabled={busy} onChange={(e) => setNextName(e.target.value)} />
        {looksLikeColours(nextName, values) && (
          <button type="button" className="min-h-11 text-sm font-medium text-primary hover:underline" onClick={() => setNextName(colourWord(values))}>
            {fmt(t.colours, { word: colourWord(values) })}
          </button>
        )}
        {values.map((value) => (
          <TextField
            key={value}
            label={fmt(t.value, { value })}
            dir="auto"
            maxLength={100}
            value={words[value] ?? value}
            disabled={busy}
            onChange={(e) => setWords((prev) => ({ ...prev, [value]: e.target.value }))}
          />
        ))}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" className="min-h-11" disabled={busy} onClick={onClose}>
            {t.cancel}
          </Button>
          <Button type="submit" className="min-h-11" disabled={busy}>
            {busy ? t.saving : t.save}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
