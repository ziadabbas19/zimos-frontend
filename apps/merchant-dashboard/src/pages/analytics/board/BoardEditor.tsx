import { useCallback, useMemo, useState } from "react";
import type { ReportsBoardCardSize } from "@store-builder/api-client";
import { Input } from "@store-builder/ui";
import { Select } from "@/components/Select";
import { readAnalyticsBoard, resetAnalyticsBoard, saveAnalyticsBoard, seedAnalyticsBoard, type BoardAnswer } from "@/lib/analyticsBoard";
import { fmt, useLocale, useT, textIn, type Messages } from "@/i18n/LocaleContext";
import { ShortcutRowEditor, type ShortcutRowEditorProps } from "@/pages/home/CustomizeShortcutsDialog";
import { boardEntries, isSectionId, newSectionId, savedEntries } from "./boardLayout";
import { BOARD_CATALOG, BOARD_CATEGORIES, isNumber } from "./cardCatalog";

const STRINGS = {
  en: { small: "Small", wide: "Wide", full: "Full width", size: "Width of {title}", addSection: "Add a section", newSection: "New section", sectionName: "Section name" },
  ar: { small: "صغير", wide: "عريض", full: "بعرض اللوحة", size: "عرض بطاقة {title}", addSection: "إضافة قسم", newSection: "قسم جديد", sectionName: "اسم القسم" },
} satisfies Messages;

const EDITOR_WORDS: ShortcutRowEditorProps["words"] = {
  en: {
    title: "Customize your board",
    description: "Choose your cards, their order and their width, and gather them in sections. This is yours alone, in this store.",
    current: "On your board",
    none: "Nothing here yet. Add a card from the list.",
    add: "Add a card",
    search: "Search cards",
    noMatch: "No card matches your search.",
    saved: "Your board is updated.",
    restored: "Default board restored. Press Done to save.",
  },
  ar: {
    title: "تخصيص لوحتك",
    description: "اختر الكروت وترتيبها وعرضها، واجمعها في أقسام. هذا الترتيب لك وحدك في هذا المتجر.",
    current: "على لوحتك",
    none: "لا يوجد شيء هنا بعد. أضف بطاقة من القائمة.",
    add: "إضافة بطاقة",
    search: "ابحث في الكروت",
    noMatch: "لا توجد بطاقة تطابق بحثك.",
    saved: "تم تحديث لوحتك.",
    restored: "استُعيدت اللوحة الافتراضية. اضغط «تم» للحفظ.",
  },
};

const SIZES: ReportsBoardCardSize[] = ["small", "wide", "full"];
const CARDS = new Map(BOARD_CATALOG.map((def) => [def.id, def]));
const MAX_SECTIONS = 12;

/** The board's editor: the shared row editor, with a width beside each card and headings to name. */
export function BoardEditor({
  workspaceId,
  answer,
  permissions,
  onClose,
}: {
  workspaceId: string;
  answer: BoardAnswer;
  permissions?: readonly string[] | null;
  onClose: () => void;
}) {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  // Null: as stored, so a newer answer that comes while nothing was touched is what is shown.
  const [sizes, setSizes] = useState<BoardAnswer["sizes"] | null>(null);
  const [sections, setSections] = useState<BoardAnswer["sections"] | null>(null);
  const refresh = useCallback(() => void readAnalyticsBoard(workspaceId), [workspaceId]);
  const [restored, setRestored] = useState(false);
  const shownSizes = sizes ?? (restored ? {} : answer.sizes);
  const shownSections = sections ?? (restored ? {} : answer.sections);

  const catalog = useMemo(() => boardEntries(shownSections, permissions), [shownSections, permissions]);
  // The server names its own cards; the reports kept as cards and the headings are this page's to name.
  const own = useMemo(() => ({ ...answer, available: [...answer.available, ...savedEntries(permissions).map((entry) => entry.id)] }), [answer, permissions]);

  return (
    <ShortcutRowEditor
      open
      onOpenChange={(open) => !open && onClose()}
      answer={own}
      made={Object.keys(shownSections)}
      catalog={catalog}
      groups={BOARD_CATEGORIES}
      idPrefix="analytics-board"
      words={EDITOR_WORDS}
      refresh={refresh}
      changed={sizes !== null || sections !== null}
      onRestore={() => {
        setSizes(null);
        setSections(null);
        setRestored(true);
      }}
      row={(entry) => {
        if (isSectionId(entry.id)) {
          return {
            title: (
              <Input
                value={shownSections[entry.id] ?? ""}
                maxLength={60}
                aria-label={t.sectionName}
                placeholder={t.sectionName}
                onChange={(event) => setSections({ ...shownSections, [entry.id]: event.target.value })}
                className="h-8 font-semibold pointer-coarse:h-11"
              />
            ),
          };
        }
        const def = CARDS.get(entry.id);
        if (def && isNumber(def)) return undefined;
        return {
          after: (
            <Select
              value={shownSizes[entry.id] ?? (def?.wide ? "wide" : "small")}
              aria-label={fmt(t.size, { title: textIn(entry.title, locale) })}
              onChange={(event) => setSizes({ ...shownSizes, [entry.id]: event.target.value as ReportsBoardCardSize })}
              className="h-8 w-24 shrink-0 text-xs pointer-coarse:h-11"
            >
              {SIZES.map((size) => (
                <option key={size} value={size}>
                  {t[size]}
                </option>
              ))}
            </Select>
          ),
        };
      }}
      extra={{
        label: t.addSection,
        make: (ids) => {
          if (ids.filter(isSectionId).length >= MAX_SECTIONS) return null;
          const id = newSectionId();
          setSections({ ...shownSections, [id]: t.newSection });
          return id;
        },
      }}
      save={(ids) =>
        saveAnalyticsBoard(workspaceId, ids, {
          sizes: Object.fromEntries(Object.entries(shownSizes).filter(([id]) => ids.includes(id))),
          // A name wiped clean goes back to the one a heading is made with.
          sections: Object.fromEntries(ids.filter(isSectionId).map((id) => [id, shownSections[id]?.trim() || t.newSection])),
        })
      }
      reset={() => resetAnalyticsBoard(workspaceId)}
      onSaved={(saved) => seedAnalyticsBoard(workspaceId, saved as BoardAnswer)}
    />
  );
}
