import { useState } from "react";
import {
  reportsBoardAddAnnotation,
  reportsBoardDeleteAnnotation,
  reportsBoardUpdateAnnotation,
  type ReportsBoardAnnotation,
  type ReportsBoardAnnotationCategory,
} from "@store-builder/api-client";
import { Button } from "@store-builder/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Field, TextField } from "@/components/Field";
import { IconDelete, IconEdit, IconNote } from "@/components/icons";
import { Select } from "@/components/Select";
import { Sheet } from "@/components/Sheet";
import { apiClient } from "@/lib/apiClient";
import { useErrorMessage } from "@/lib/errorMessages";
import { dayString, parseDay } from "@/lib/reportRange";
import { fmt, getIntlLocale, useCommon, useT, type Messages } from "@/i18n/LocaleContext";
import type { Timeline } from "./timeline";

const STRINGS = {
  en: {
    button: "Notes",
    title: "Notes on the charts",
    hint: "Write what happened on a day, so a rise or a drop explains itself later. Everyone who opens the analytics sees them.",
    showNotes: "Show the store's notes on the charts",
    showEvents: "Show what changed in the store on the charts",
    what: "What happened",
    placeholder: "Began the Facebook campaign",
    day: "Day",
    until: "Until (optional)",
    category: "About",
    more: "Details (optional)",
    add: "Add note",
    update: "Save note",
    needTitle: "Write what happened.",
    needDay: "Pick the day.",
    badEnd: "The last day must not be before the first.",
    list: "In these dates",
    none: "No notes in these dates.",
    edit: "Edit {title}",
    remove: "Delete {title}",
    removeTitle: "Delete this note?",
    removeHint: "It leaves the charts for everyone in the store.",
    marketing: "Marketing",
    discounts: "Discounts and prices",
    products: "Products",
    website: "Website",
    fulfillment: "Stock and shipping",
    operations: "Operations",
    other: "Other",
  },
  ar: {
    button: "ملاحظات",
    title: "ملاحظات على الرسوم",
    hint: "اكتب ما حدث في يوم معين، حتى تعرف لاحقًا سبب أي ارتفاع أو انخفاض. يراها كل من يفتح التحليلات.",
    showNotes: "إظهار ملاحظات المتجر على الرسوم",
    showEvents: "إظهار ما تغيّر في المتجر على الرسوم",
    what: "ماذا حدث",
    placeholder: "بدأنا حملة فيسبوك",
    day: "اليوم",
    until: "حتى (اختياري)",
    category: "تخص",
    more: "تفاصيل (اختياري)",
    add: "إضافة ملاحظة",
    update: "حفظ الملاحظة",
    needTitle: "اكتب ما حدث.",
    needDay: "اختر اليوم.",
    badEnd: "لا يمكن أن يكون آخر يوم قبل أول يوم.",
    list: "في هذه الفترة",
    none: "لا توجد ملاحظات في هذه الفترة.",
    edit: "تعديل {title}",
    remove: "حذف {title}",
    removeTitle: "حذف هذه الملاحظة؟",
    removeHint: "ستختفي من الرسوم لكل من في المتجر.",
    marketing: "التسويق",
    discounts: "الخصومات والأسعار",
    products: "المنتجات",
    website: "الموقع",
    fulfillment: "المخزون والشحن",
    operations: "التشغيل",
    other: "أخرى",
  },
} satisfies Messages;

const CATEGORIES: ReportsBoardAnnotationCategory[] = ["marketing", "discounts", "products", "website", "fulfillment", "operations", "other"];

interface Draft {
  title: string;
  description: string;
  category: ReportsBoardAnnotationCategory;
  startsOn: string;
  endsOn: string;
}
const blank = (): Draft => ({ title: "", description: "", category: "marketing", startsOn: dayString(new Date()), endsOn: "" });

function dayName(day: string): string {
  const date = parseDay(day);
  return date ? new Intl.DateTimeFormat(getIntlLocale(), { day: "numeric", month: "short", year: "numeric" }).format(date) : day;
}

/** The store's notes under the charts: a new one, those of the dates on screen, and what is shown. */
export function NotesButton({ workspaceId, timeline }: { workspaceId: string; timeline: Timeline }) {
  const t = useT(STRINGS);
  const [open, setOpen] = useState(false);
  if (!timeline.data) return null;
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <IconNote className="size-4" aria-hidden />
        {t.button}
      </Button>
      {open && <NotesDialog workspaceId={workspaceId} timeline={timeline} onClose={() => setOpen(false)} />}
    </>
  );
}

const ICON_BUTTON =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:size-11";

function NotesDialog({ workspaceId, timeline, onClose }: { workspaceId: string; timeline: Timeline; onClose: () => void }) {
  const t = useT(STRINGS);
  const common = useCommon();
  const errorMessage = useErrorMessage();
  const { data, shown, setShown, reload } = timeline;
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<ReportsBoardAnnotation | null>(null);

  const badEnd = draft.endsOn !== "" && draft.endsOn < draft.startsOn;
  const set = (part: Partial<Draft>) => setDraft((d) => ({ ...d, ...part }));

  function startOver() {
    setDraft(blank());
    setEditing(null);
    setChecked(false);
    setError(null);
  }

  async function save() {
    setChecked(true);
    if (!draft.title.trim() || !draft.startsOn || badEnd) return;
    setSaving(true);
    setError(null);
    const body = { ...draft, title: draft.title.trim(), description: draft.description.trim() || null, endsOn: draft.endsOn || null };
    try {
      await (editing ? reportsBoardUpdateAnnotation(apiClient, workspaceId, editing, body) : reportsBoardAddAnnotation(apiClient, workspaceId, body));
      startOver();
      reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={t.title}
      description={t.hint}
      footer={
        <>
          <Button variant="outline" onClick={editing ? startOver : onClose}>
            {editing ? common.cancel : common.close}
          </Button>
          <Button disabled={saving} onClick={() => void save()}>
            {saving ? common.saving : editing ? t.update : t.add}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t.what}
            placeholder={t.placeholder}
            className="sm:col-span-2"
            maxLength={75}
            value={draft.title}
            error={checked && !draft.title.trim() ? t.needTitle : undefined}
            onChange={(event) => set({ title: event.target.value })}
          />
          <TextField label={t.day} type="date" value={draft.startsOn} error={checked && !draft.startsOn ? t.needDay : undefined} onChange={(event) => set({ startsOn: event.target.value })} />
          <TextField label={t.until} type="date" value={draft.endsOn} error={checked && badEnd ? t.badEnd : undefined} onChange={(event) => set({ endsOn: event.target.value })} />
          <Field label={t.category}>
            {(props) => (
              <Select {...props} value={draft.category} onChange={(event) => set({ category: event.target.value as ReportsBoardAnnotationCategory })} className="w-full pointer-coarse:h-11">
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {t[category]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <TextField label={t.more} maxLength={150} value={draft.description} onChange={(event) => set({ description: event.target.value })} />
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <section aria-label={t.list} className="border-t border-line pt-4">
          <h3 className="text-sm font-semibold text-ink">{t.list}</h3>
          {!data || data.annotations.length === 0 ? (
            <p className="mt-2 text-sm text-ink-soft">{t.none}</p>
          ) : (
            <ul className="mt-1 divide-y divide-line">
              {data.annotations.map((note) => (
                <li key={note.id} className="flex items-center gap-1 py-2">
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium text-ink">
                      <bdi>{note.title}</bdi>
                    </p>
                    <p className="text-xs leading-5 text-ink-soft">
                      {dayName(note.startsOn)}
                      {note.endsOn && ` – ${dayName(note.endsOn)}`} · {t[note.category]}
                    </p>
                    {note.description && <p className="text-xs leading-5 text-ink-soft">{note.description}</p>}
                  </div>
                  <button
                    type="button"
                    className={ICON_BUTTON}
                    aria-label={fmt(t.edit, { title: note.title })}
                    onClick={() => {
                      setEditing(note.id);
                      setDraft({ title: note.title, description: note.description ?? "", category: note.category, startsOn: note.startsOn, endsOn: note.endsOn ?? "" });
                    }}
                  >
                    <IconEdit className="size-4" aria-hidden />
                  </button>
                  <button type="button" className={ICON_BUTTON} aria-label={fmt(t.remove, { title: note.title })} onClick={() => setLeaving(note)}>
                    <IconDelete className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="border-t border-line pt-3">
          {(
            [
              ["notes", t.showNotes],
              ["events", t.showEvents],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex min-h-9 cursor-pointer items-center gap-2 text-sm text-ink pointer-coarse:min-h-11">
              <input type="checkbox" checked={shown[key]} onChange={() => setShown({ ...shown, [key]: !shown[key] })} className="size-4 accent-primary" />
              {label}
            </label>
          ))}
        </div>
      </div>
      <ConfirmDialog
        open={leaving !== null}
        destructive
        title={t.removeTitle}
        description={t.removeHint}
        confirmLabel={common.delete}
        onCancel={() => setLeaving(null)}
        onConfirm={async () => {
          if (!leaving) return;
          await reportsBoardDeleteAnnotation(apiClient, workspaceId, leaving.id);
          if (editing === leaving.id) startOver();
          setLeaving(null);
          reload();
        }}
      />
    </Sheet>
  );
}
