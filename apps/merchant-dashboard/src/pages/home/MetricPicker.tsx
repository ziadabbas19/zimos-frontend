import { useEffect, useRef, useState, type RefObject } from "react";
import { cn } from "@store-builder/ui";
import type { InsightsMetricKey } from "@store-builder/api-client";
import { IconCheck, IconSearch } from "@/components/icons";
import { Popover } from "@/components/Popover";
import { inLanguage, useCommon, useLocale, useT, textIn, type Messages } from "@/i18n/LocaleContext";
import { HOME_METRICS, type HomeNumbers } from "./homeMetrics";

const STRINGS = {
  en: { title: "Choose a number", search: "Search numbers", shown: "On Home now", none: "No number with this name." },
  ar: { title: "اختر الرقم", search: "ابحث عن رقم", shown: "معروض الآن", none: "لا يوجد رقم بهذا الاسم." },
} satisfies Messages;

/** The numbers a place on Home can hold, with a search over their names. One that is shown already changes places with this one. */
export function MetricPicker({
  open,
  onClose,
  anchorRef,
  numbers,
  index,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  numbers: HomeNumbers;
  /** The place being filled. */
  index: number;
  onPick: (id: InsightsMetricKey) => void;
}) {
  const t = useT(STRINGS);
  const common = useCommon();
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    setQuery("");
    field.current?.focus({ preventScroll: true });
  }, [open]);

  const wanted = query.trim().toLowerCase();
  // Either language finds it: a merchant may know the number by its English name.
  const found = HOME_METRICS.filter(({ title }) => !wanted || title.ar.includes(wanted) || title.en.toLowerCase().includes(wanted) || inLanguage(title.en).toLowerCase().includes(wanted));

  return (
    <Popover open={open} onClose={onClose} anchorRef={anchorRef} closeLabel={common.close} className="w-[min(34rem,calc(100vw_-_1rem))]">
      <div role="dialog" aria-label={t.title} className="p-3">
        <label className="flex h-10 items-center gap-2 rounded-xl border border-line-strong px-3 focus-within:outline-2 focus-within:outline-primary pointer-coarse:h-11">
          <IconSearch className="size-4 shrink-0 text-ink-soft" aria-hidden />
          <input
            ref={field}
            type="search"
            aria-label={t.search}
            placeholder={t.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
          />
        </label>
        {found.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-ink-soft">{t.none}</p>
        ) : (
          <div className="mt-2 max-h-[min(22rem,55vh)] overflow-y-auto">
            <ul className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
              {found.map(({ id, title, icon: Glyph }) => {
                const here = numbers[index] === id;
                const shown = here || numbers.includes(id);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      aria-pressed={here}
                      onClick={() => onPick(id)}
                      className={cn(
                        "flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm text-ink transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none pointer-coarse:min-h-11",
                        here && "bg-primary-soft font-medium"
                      )}
                    >
                      <Glyph aria-hidden className={cn("size-5 shrink-0", here ? "text-primary" : "text-ink-soft")} strokeWidth={1.75} />
                      <span className="min-w-0 flex-1">{textIn(title, locale)}</span>
                      {/* Ticked: it is on Home. The filled tick is this card's own number. */}
                      {shown && (
                        <span
                          title={here ? undefined : t.shown}
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-full",
                            here ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary"
                          )}
                        >
                          <IconCheck className="size-3" strokeWidth={3} aria-hidden />
                          {!here && <span className="sr-only">{t.shown}</span>}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </Popover>
  );
}
