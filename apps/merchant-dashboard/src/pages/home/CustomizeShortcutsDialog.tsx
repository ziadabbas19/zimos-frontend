import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { dashboardResetHomeShortcuts, dashboardSetHomeShortcuts, type HomeShortcuts } from "@store-builder/api-client";
import { Button, Input, cn } from "@store-builder/ui";
import { IconArrowDown, IconArrowUp, IconCheck, IconDragHandle, IconEyeOff, IconPlus, IconSearch, IconUndo } from "@/components/icons";
import { SheetBody, SheetFooter, SheetFrame, SheetHeader } from "@/components/Sheet";
import { useToast } from "@/components/Toast";
import { apiClient } from "@/lib/apiClient";
import { useErrorMessage } from "@/lib/errorMessages";
import { readHomeShortcuts, seedHomeShortcuts } from "@/lib/homeShortcuts";
import { matchScore } from "@/lib/search/match";
import { usePlanFeatures } from "@/lib/usePlanFeatures";
import { fmt, useCommon, useLocale, useT, textIn, type Locale, type Messages } from "@/i18n/LocaleContext";
import {
  SHORTCUT_CATALOG,
  SHORTCUT_CATEGORY_LABELS,
  categoriesOf,
  shortcutAllowed,
  shortcutsOf,
  type RowEntry,
} from "@/pages/home/shortcutCatalog";

const STRINGS = {
  en: {
    title: "Customize shortcuts",
    description: "Choose what shows on your Home page and in what order. Only you see this, in this store.",
    current: "Your shortcuts",
    count: "{n} of {max}",
    none: "Nothing here yet. Add a shortcut from the list.",
    add: "Add a shortcut",
    search: "Search pages",
    all: "All",
    categories: "Filter by section",
    noMatch: "No page matches your search.",
    full: "You've reached the limit of {max} shortcuts. Hide one to add another.",
    reorder: "Reorder {title}",
    moveUp: "Move {title} up",
    moveDown: "Move {title} down",
    hide: "Hide {title}",
    restore: "Restore defaults",
    done: "Done",
    saved: "Shortcuts updated.",
    notAllowed: "One of these pages is no longer available to you. The list has been updated, so check it and try again.",
    movedTo: "{title} moved to position {n} of {m}.",
    added: "{title} added.",
    hidden: "{title} hidden.",
    restored: "Default shortcuts restored. Press Done to save.",
    dragHelp: "To reorder, press Space or Enter, move with the up and down arrow keys, then press Space or Enter again. Press Escape to cancel.",
    dragStart: "Picked up {title}.",
    dragOver: "{title} is over position {n} of {m}.",
    dragEnd: "{title} dropped at position {n} of {m}.",
    dragCancel: "Reordering cancelled. {title} stays where it was.",
  },
  ar: {
    title: "تخصيص الاختصارات",
    description: "اختر ما يظهر في صفحتك الرئيسية وترتيبه. هذا الترتيب لك وحدك في هذا المتجر.",
    current: "اختصاراتك",
    count: "{n} من {max}",
    none: "لا يوجد شيء هنا بعد. أضف اختصارًا من القائمة.",
    add: "إضافة اختصار",
    search: "ابحث في الصفحات",
    all: "الكل",
    categories: "تصفية حسب القسم",
    noMatch: "لا توجد صفحة تطابق بحثك.",
    full: "وصلت إلى الحد الأقصى وهو {max} اختصارًا. أخفِ أحدها لإضافة غيره.",
    reorder: "إعادة ترتيب {title}",
    moveUp: "تحريك {title} لأعلى",
    moveDown: "تحريك {title} لأسفل",
    hide: "إخفاء {title}",
    restore: "استعادة الافتراضي",
    done: "تم",
    saved: "تم تحديث الاختصارات.",
    notAllowed: "إحدى هذه الصفحات لم تعد متاحة لك. حدّثنا القائمة، فراجعها وحاول مرة أخرى.",
    movedTo: "نُقل {title} إلى الموضع {n} من {m}.",
    added: "أُضيف {title}.",
    hidden: "أُخفي {title}.",
    restored: "استُعيدت الاختصارات الافتراضية. اضغط «تم» للحفظ.",
    dragHelp: "لإعادة الترتيب اضغط المسافة أو Enter، ثم حرّك بسهمي أعلى وأسفل، ثم اضغط المسافة أو Enter مرة أخرى. اضغط Escape للإلغاء.",
    dragStart: "تم التقاط {title}.",
    dragOver: "{title} فوق الموضع {n} من {m}.",
    dragEnd: "وُضع {title} في الموضع {n} من {m}.",
    dragCancel: "أُلغيت إعادة الترتيب. بقي {title} في مكانه.",
  },
} satisfies Messages;

const ICON_BUTTON =
  "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-35 aria-disabled:hover:bg-transparent aria-disabled:hover:text-ink-soft pointer-coarse:size-11";

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, i) => id === b[i]);

interface RowProps {
  entry: RowEntry;
  index: number;
  total: number;
  onMove: (id: string, delta: -1 | 1) => void;
  onHide: (id: string) => void;
  parts?: RowParts;
  t: EditorStrings;
}

function ShortcutRow({ entry, index, total, onMove, onHide, parts, t }: RowProps) {
  const { locale } = useLocale();
  const title = textIn(entry.title, locale);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: entry.id });
  const Icon = entry.icon;
  return (
    <li
      ref={setNodeRef}
      data-row={entry.id}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        parts?.after && "max-sm:flex-wrap",
        "flex items-center gap-1 rounded-xl bg-paper-raised py-0.5 pe-1 ring-1 ring-line",
        isDragging && "relative z-10 shadow-[var(--shadow-raised)]"
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={fmt(t.reorder, { title })}
        title={fmt(t.reorder, { title })}
        className={cn(ICON_BUTTON, "cursor-grab touch-none active:cursor-grabbing")}
      >
        <IconDragHandle className="size-4" aria-hidden />
      </button>
      <Icon className="size-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 flex-1 ps-1.5 text-sm leading-tight text-ink">{parts?.title ?? title}</span>
      {/* On a phone the title keeps its line: this goes under it. */}
      {parts?.after && <span className="max-sm:order-last max-sm:basis-full max-sm:ps-9 max-sm:pb-1">{parts.after}</span>}
      <button
        type="button"
        aria-label={fmt(t.moveUp, { title })}
        title={fmt(t.moveUp, { title })}
        aria-disabled={index === 0}
        onClick={() => index > 0 && onMove(entry.id, -1)}
        className={ICON_BUTTON}
      >
        <IconArrowUp className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        aria-label={fmt(t.moveDown, { title })}
        title={fmt(t.moveDown, { title })}
        aria-disabled={index === total - 1}
        onClick={() => index < total - 1 && onMove(entry.id, 1)}
        className={ICON_BUTTON}
      >
        <IconArrowDown className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        data-shortcut-hide={entry.id}
        aria-label={fmt(t.hide, { title })}
        title={fmt(t.hide, { title })}
        onClick={() => onHide(entry.id)}
        className={ICON_BUTTON}
      >
        <IconEyeOff className="size-4" aria-hidden />
      </button>
    </li>
  );
}

function CatalogRow({ entry, on, full, onToggle }: { entry: RowEntry; on: boolean; full: boolean; onToggle: (id: string) => void }) {
  const { locale } = useLocale();
  const Icon = entry.icon;
  const locked = full && !on;
  const State = on ? IconCheck : IconPlus;
  return (
    <li>
      <button
        type="button"
        aria-pressed={on}
        aria-disabled={locked}
        onClick={() => !locked && onToggle(entry.id)}
        className={cn(
          "flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-start text-sm text-ink transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:min-h-11",
          locked && "cursor-not-allowed opacity-50 hover:bg-transparent"
        )}
      >
        <Icon className="size-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden />
        <span className="min-w-0 flex-1 leading-tight">{textIn(entry.title, locale)}</span>
        <State className={cn("size-4 shrink-0", on ? "text-primary" : "text-ink-soft")} aria-hidden />
      </button>
    </li>
  );
}

function AddSection({
  entries,
  chosen,
  full,
  max,
  onToggle,
  idPrefix,
  groups,
  t,
}: {
  entries: readonly RowEntry[];
  chosen: ReadonlySet<string>;
  full: boolean;
  max: number;
  onToggle: (id: string) => void;
  idPrefix: string;
  groups?: RowGroups;
  t: EditorStrings;
}) {
  const { locale } = useLocale();
  const labels: Record<string, string> = textIn((groups?.labels ?? SHORTCUT_CATEGORY_LABELS), locale);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const categories = useMemo<string[]>(
    () => (groups ? groups.order.filter((value) => entries.some((entry) => entry.category === value)) : categoriesOf(entries)),
    [entries, groups]
  );

  const searching = query.trim() !== "";
  const shown = entries.filter((entry) => (!category || entry.category === category) && (!searching || matchScore(query, entry.search) > 0));

  return (
    <section aria-labelledby={`${idPrefix}-add`} className="min-w-0">
      <h3 id={`${idPrefix}-add`} tabIndex={-1} className="text-sm font-semibold text-ink outline-none">
        {t.add}
      </h3>
      <div className="relative mt-2">
        <IconSearch className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t.search} placeholder={t.search} className="ps-8" />
      </div>
      <div role="group" aria-label={t.categories} className="mt-2 flex flex-wrap gap-1.5">
        {[null, ...categories].map((value) => (
          <button
            key={value ?? "all"}
            type="button"
            aria-pressed={category === value}
            onClick={() => setCategory(value)}
            className={cn(
              "min-h-7 cursor-pointer rounded-full px-2.5 text-xs font-medium ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:min-h-9",
              category === value ? "bg-primary-soft text-primary-dark ring-primary/40 dark:text-primary" : "text-ink-soft ring-line hover:bg-paper-sunken hover:text-ink"
            )}
          >
            {value ? labels[value] : t.all}
          </button>
        ))}
      </div>
      {full && <p className="mt-2 text-xs text-ink-soft">{fmt(t.full, { max })}</p>}
      {shown.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">{t.noMatch}</p>
      ) : (
        <div className="mt-2 space-y-3">
          {categories
            .filter((value) => shown.some((entry) => entry.category === value))
            .map((value) => (
              <div key={value}>
                <h4 className="px-2 text-xs font-semibold text-ink-soft">{labels[value]}</h4>
                <ul className="mt-0.5">
                  {shown
                    .filter((entry) => entry.category === value)
                    .map((entry) => (
                      <CatalogRow key={entry.id} entry={entry} on={chosen.has(entry.id)} full={full} onToggle={onToggle} />
                    ))}
                </ul>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}

function useFocusAfterChange(root: RefObject<HTMLElement | null>) {
  const next = useRef<string | null>(null);
  // After a row left, its button with it: where the keyboard goes on.
  useLayoutEffect(() => {
    if (!next.current) return;
    root.current?.querySelector<HTMLElement>(next.current)?.focus();
    next.current = null;
  });
  return (selector: string) => {
    next.current = selector;
  };
}

export interface CustomizeShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  answer: HomeShortcuts;
  permissions?: readonly string[] | null;
}

/** The Home page's row: the editor below with the Home row's catalogue and endpoints. */
export function CustomizeShortcutsDialog({ workspaceId, ...props }: CustomizeShortcutsDialogProps) {
  const refresh = useCallback(() => void readHomeShortcuts(workspaceId), [workspaceId]);
  return (
    <ShortcutRowEditor
      {...props}
      catalog={SHORTCUT_CATALOG}
      idPrefix="home-shortcuts"
      refresh={refresh}
      save={(ids) => dashboardSetHomeShortcuts(apiClient, workspaceId, ids)}
      reset={() => dashboardResetHomeShortcuts(apiClient, workspaceId)}
      onSaved={(saved) => seedHomeShortcuts(workspaceId, saved)}
    />
  );
}

export type EditorStrings = (typeof STRINGS)["en"];

/** The headings the catalogue is listed under, in order. Left out: the side menu's groups. */
export interface RowGroups {
  order: readonly string[];
  labels: Record<Locale, Record<string, string>>;
}

/** What a row shows of its own: in place of its title, and after it. */
export interface RowParts {
  title?: ReactNode;
  after?: ReactNode;
}

export interface ShortcutRowEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  answer: HomeShortcuts;
  permissions?: readonly string[] | null;
  /** Every entry the row can hold in this build (the server's `available` narrows it). */
  catalog: readonly RowEntry[];
  /** The ids of the two lists' headings start with it. */
  idPrefix: string;
  /** Reads the row again: when the editor opens, and after a refused save. */
  refresh: () => void;
  save: (ids: string[]) => Promise<HomeShortcuts>;
  reset: () => Promise<HomeShortcuts>;
  onSaved: (answer: HomeShortcuts) => void;
  /** The words that differ from the Home row's. */
  words?: Partial<Record<Locale, Partial<EditorStrings>>>;
  groups?: RowGroups;
  row?: (entry: RowEntry) => RowParts | undefined;
  /** Something other than the list was changed: Done saves even with the same list. */
  changed?: boolean;
  /** Entries made in the editor itself (a heading), which the server does not list. */
  made?: readonly string[];
  /** A button that makes one, at the end of the row; null when no more may be made. */
  extra?: { label: string; make: (ids: string[]) => string | null };
  /** The default list was put back: what else was changed goes with it. */
  onRestore?: () => void;
}

/**
 * A row's editor (the Home shortcuts, the phone's bottom bar, the Analytics board): the entries
 * this member has, in order, to reorder (drag by the grip, or the up and down
 * buttons on a phone or with a keyboard) and hide, and the catalogue to add
 * from. Nothing is saved until Done, as one replacement of the whole row;
 * closing any other way leaves the row as it was.
 */
export function ShortcutRowEditor({ open, onOpenChange, answer, permissions, catalog, idPrefix, refresh, save, reset, onSaved, words, groups, row, changed = false, made, extra, onRestore }: ShortcutRowEditorProps) {
  const base = useT(STRINGS);
  const common = useCommon();
  const { locale } = useLocale();
  const t: EditorStrings = { ...base, ...(textIn(words, locale) ?? {}) };
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { gated } = usePlanFeatures();

  const [draft, setDraft] = useState<string[]>(answer.shortcuts);
  const [touched, setTouched] = useState(false);
  // Pressed "Restore defaults" and changed nothing since: Done forgets the list instead of saving one.
  const [restoring, setRestoring] = useState(false);
  const [seen, setSeen] = useState(answer);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfterChange(bodyRef);
  // Escape while a row is being carried cancels the move, not the whole editor.
  const dragging = useRef(false);

  // The newest row: another device may have changed it since this page loaded.
  useEffect(() => {
    refresh();
  }, [refresh]);
  if (answer !== seen) {
    setSeen(answer);
    if (!touched) setDraft(answer.shortcuts);
  }

  const access = { permissions, available: made ? [...answer.available, ...made] : answer.available, gated };
  const entries = catalog.filter((entry) => shortcutAllowed(entry, access));
  const rows = shortcutsOf(draft, access, catalog);
  const ids = rows.map((entry) => entry.id as string);
  const chosen = new Set(ids);
  const full = rows.length >= answer.max;
  const titleOf = (id: unknown) => textIn(rows.find((entry) => entry.id === id)?.title, locale) ?? "";
  const positionOf = (id: unknown) => ids.indexOf(String(id)) + 1;

  function change(next: string[], message: string) {
    setDraft(next);
    setTouched(true);
    setRestoring(false);
    setStatus(message);
    setError(null);
  }

  function move(id: string, delta: -1 | 1) {
    const from = ids.indexOf(id);
    const to = from + delta;
    change(arrayMove(ids, from, to), fmt(t.movedTo, { title: titleOf(id), n: to + 1, m: ids.length }));
  }

  function hide(id: string) {
    const from = ids.indexOf(id);
    const next = ids.filter((other) => other !== id);
    change(next, fmt(t.hidden, { title: titleOf(id) }));
    const neighbour = next[from] ?? next[from - 1];
    focusAfter(neighbour ? `[data-shortcut-hide="${neighbour}"]` : `#${idPrefix}-current`);
  }

  function toggle(id: string) {
    const entry = entries.find((candidate) => candidate.id === id);
    if (chosen.has(id)) change(ids.filter((other) => other !== id), fmt(t.hidden, { title: textIn(entry?.title, locale) ?? "" }));
    else if (!full) change([...ids, id], fmt(t.added, { title: textIn(entry?.title, locale) ?? "" }));
  }

  function addExtra() {
    const id = full ? null : (extra?.make(ids) ?? null);
    if (!id) return;
    change([...ids, id], fmt(t.added, { title: extra?.label ?? "" }));
    focusAfter(`[data-row="${id}"] input`);
  }

  function restore() {
    setDraft(answer.defaults);
    setTouched(true);
    setRestoring(true);
    setStatus(t.restored);
    setError(null);
    onRestore?.();
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    releaseDrag();
    if (!over || active.id === over.id) return;
    const to = ids.indexOf(String(over.id));
    change(arrayMove(ids, ids.indexOf(String(active.id)), to), fmt(t.movedTo, { title: titleOf(active.id), n: to + 1, m: ids.length }));
  }

  // On a phone the row fills the sheet: this is the way to know the list to add from is under it.
  function goToAdd() {
    const heading = document.getElementById(`${idPrefix}-add`);
    heading?.scrollIntoView({ block: "start", behavior: "smooth" });
    heading?.focus({ preventScroll: true });
  }

  // A tick later: the Escape that cancels a move also reaches the dialog's own listener on the document.
  function releaseDrag() {
    window.setTimeout(() => {
      dragging.current = false;
    });
  }

  async function done() {
    // The same row, and no arranged list to forget: nothing to tell the server.
    if (sameList(ids, answer.shortcuts) && !changed && !(restoring && answer.customized)) {
      onOpenChange(false);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saved = restoring && !changed && sameList(ids, answer.defaults) ? await reset() : await save(ids);
      onSaved(saved);
      toast.success(t.saved);
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, { HOME_SHORTCUT_NOT_ALLOWED: t.notAllowed }));
      // What this member may have changed under them: the lists above narrow to it.
      refresh();
    } finally {
      setSaving(false);
    }
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const announcements: Announcements = {
    onDragStart: ({ active }) => fmt(t.dragStart, { title: titleOf(active.id) }),
    onDragOver: ({ active, over }) => (over ? fmt(t.dragOver, { title: titleOf(active.id), n: positionOf(over.id), m: ids.length }) : undefined),
    onDragEnd: ({ active, over }) => (over ? fmt(t.dragEnd, { title: titleOf(active.id), n: positionOf(over.id), m: ids.length }) : undefined),
    onDragCancel: ({ active }) => fmt(t.dragCancel, { title: titleOf(active.id) }),
  };

  const atDefault = !answer.customized && !changed && sameList(ids, answer.defaults);

  return (
    <SheetFrame
      open={open}
      onOpenChange={(next) => {
        if (!next && dragging.current) return;
        onOpenChange(next);
      }}
      size={row ? undefined : "lg"}
      className={row && "sm:max-w-[58rem]"}
      popupProps={{
        // The popup's own handler stops an Escape from going on, and the drag listens for it on the document.
        onKeyDown(event) {
          if (event.key === "Escape" && dragging.current) event.preventBaseUIHandler();
        },
      }}
    >
      <SheetHeader title={t.title} description={t.description} />
      <SheetBody>
        <div ref={bodyRef} className={cn("grid gap-6", row ? "sm:grid-cols-[3fr_2fr]" : "sm:grid-cols-2")}>
          <section aria-labelledby={`${idPrefix}-current`} className="min-w-0 sm:sticky sm:top-0 sm:self-start">
            <div className="flex items-center gap-2">
              <h3 id={`${idPrefix}-current`} tabIndex={-1} className="text-sm font-semibold text-ink outline-none">
                {t.current}
              </h3>
              <span className="me-auto text-xs tabular-nums text-ink-soft">{fmt(t.count, { n: rows.length, max: answer.max })}</span>
              <button
                type="button"
                onClick={goToAdd}
                className="flex min-h-11 cursor-pointer items-center gap-1 rounded-full px-2 text-xs font-medium text-primary focus-visible:outline-2 focus-visible:outline-primary sm:hidden"
              >
                <IconPlus className="size-3.5" aria-hidden />
                {t.add}
              </button>
            </div>
            {rows.length === 0 ? (
              <p className="mt-2 rounded-xl border border-dashed border-line px-3 py-4 text-sm text-ink-soft">{t.none}</p>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis]}
                accessibility={{ announcements, screenReaderInstructions: { draggable: t.dragHelp } }}
                onDragStart={() => {
                  dragging.current = true;
                }}
                onDragEnd={onDragEnd}
                onDragCancel={releaseDrag}
              >
                <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                  <ol className="mt-2 space-y-1">
                    {rows.map((entry, index) => (
                      <ShortcutRow key={entry.id} entry={entry} index={index} total={rows.length} onMove={move} onHide={hide} parts={row?.(entry)} t={t} />
                    ))}
                  </ol>
                </SortableContext>
              </DndContext>
            )}
            {extra && (
              <Button type="button" variant="ghost" size="sm" disabled={full} onClick={addExtra} className="mt-2">
                <IconPlus className="size-4" aria-hidden />
                {extra.label}
              </Button>
            )}
          </section>
          <AddSection entries={entries} chosen={chosen} full={full} max={answer.max} onToggle={toggle} idPrefix={idPrefix} groups={groups} t={t} />
        </div>
        <p role="status" className="sr-only">
          {status}
        </p>
      </SheetBody>
      {error && (
        <p role="alert" className="shrink-0 px-5 pt-3 text-sm text-danger">
          {error}
        </p>
      )}
      <SheetFooter>
        <Button type="button" variant="ghost" aria-disabled={atDefault} onClick={() => !atDefault && restore()} className={cn("sm:me-auto", atDefault && "cursor-not-allowed opacity-50")}>
          <IconUndo className="size-4" aria-hidden />
          {t.restore}
        </Button>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          {common.cancel}
        </Button>
        <Button type="button" disabled={saving} onClick={() => void done()}>
          {t.done}
        </Button>
      </SheetFooter>
    </SheetFrame>
  );
}
