import { useState } from "react";
import { cn } from "@store-builder/ui";
import { IconCaretDown, IconCaretUp, IconCaretUpDown, IconCheck, IconFilter } from "@/components/icons";
import { TriggerPopover } from "@/components/TriggerPopover";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { open: "Sort or filter by {name}", search: "Search", noMatch: "Nothing by that name.", loading: "Loading…" },
  ar: { open: "الترتيب أو التصفية حسب {name}", search: "بحث", noMatch: "لا شيء بهذا الاسم.", loading: "جارٍ التحميل…" },
} satisfies Messages;

export interface ColumnMenuOption {
  value: string;
  label: string;
  count?: number;
}

/** One question a heading answers: how to sort by it, or which of its values to keep. */
export interface ColumnMenuGroup {
  id: string;
  label: string;
  value: string;
  /** Null while they are read. */
  options: readonly ColumnMenuOption[] | null;
  onChange: (value: string) => void;
}

export interface ColumnMenuState {
  groups: readonly ColumnMenuGroup[];
  /** The list is sorted by this column. */
  sorted?: "ascending" | "descending";
  /** The list is filtered by this column. */
  filtered?: boolean;
  /** One more line at the foot, for what does not fit in a short list. */
  more?: { label: string; onSelect: () => void };
  onOpen?: () => void;
}

/** From this many choices on, a list has a search over it. */
const SEARCH_FROM = 12;

/**
 * A heading of the orders table that opens its own sort and filters. The
 * arrows say it can be pressed; once the list is sorted or filtered by it, it
 * takes the store's colour and shows which way, or the filter's mark.
 */
export function ColumnMenu({ label, menu }: { label: string; menu: ColumnMenuState }) {
  const t = useT(STRINGS);
  const [open, setOpen] = useState(false);
  const active = Boolean(menu.sorted || menu.filtered);
  const Mark = menu.sorted === "ascending" ? IconCaretUp : menu.sorted === "descending" ? IconCaretDown : menu.filtered ? IconFilter : IconCaretUpDown;

  return (
    <TriggerPopover
      label={fmt(t.open, { name: label })}
      align="start"
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) menu.onOpen?.();
      }}
      className="max-h-[min(26rem,70vh)] w-60 overflow-y-auto p-1.5"
      trigger={
        <button
          type="button"
          title={fmt(t.open, { name: label })}
          data-active={active ? "" : undefined}
          className={cn(
            "relative -mx-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 transition-colors after:absolute after:-inset-y-2.5 after:inset-x-0 after:content-[''] hover:text-ink focus-visible:outline-2 focus-visible:outline-primary",
            active && "text-primary-dark hover:text-primary-dark dark:text-primary dark:hover:text-primary"
          )}
        >
          {label}
          <Mark aria-hidden className={cn("size-3.5 shrink-0", !active && "opacity-60")} />
        </button>
      }
    >
      {menu.groups.map((group, index) => (
        <OptionList
          key={group.id}
          group={group}
          divided={index > 0}
          onPick={(value) => {
            group.onChange(value);
            setOpen(false);
          }}
        />
      ))}
      {menu.more && (
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            menu.more?.onSelect();
          }}
          className={cn(OPTION, "mt-1 font-medium text-primary-dark dark:text-primary")}
        >
          {menu.more.label}
        </button>
      )}
    </TriggerPopover>
  );
}

const OPTION =
  "flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-start text-[13px] leading-5 text-ink hover:bg-paper-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11";

function OptionList({ group, divided, onPick }: { group: ColumnMenuGroup; divided: boolean; onPick: (value: string) => void }) {
  const t = useT(STRINGS);
  const [search, setSearch] = useState("");
  const options = group.options;
  const needle = search.trim().toLowerCase();
  const shown = options?.filter((option) => !needle || option.label.toLowerCase().includes(needle)) ?? [];

  return (
    <div role="group" aria-label={group.label} className={cn(divided && "mt-1.5 border-t border-line pt-1.5")}>
      <p className="px-2 pt-1 pb-1 text-xs leading-4 font-medium text-ink-soft">{group.label}</p>
      {options === null && <p className="px-2 py-1.5 text-[13px] text-ink-soft">{t.loading}</p>}
      {options && options.length >= SEARCH_FROM && (
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.search}
          aria-label={`${t.search}: ${group.label}`}
          className="mb-1 h-9 w-full rounded-lg border border-line bg-paper-raised px-2.5 text-[13px] text-ink outline-none placeholder:text-ink-soft focus-visible:border-primary"
        />
      )}
      {shown.map((option) => {
        const chosen = option.value === group.value;
        return (
          <button key={option.value} type="button" aria-pressed={chosen} onClick={() => onPick(option.value)} className={cn(OPTION, chosen && "font-semibold")}>
            <bdi className="min-w-0 flex-1 truncate text-left rtl:text-right">{option.label}</bdi>
            {option.count !== undefined && <span className="text-xs font-normal text-ink-soft tabular-nums">{option.count}</span>}
            <IconCheck aria-hidden className={cn("size-4 shrink-0 text-primary", !chosen && "invisible")} />
          </button>
        );
      })}
      {needle && shown.length === 0 && <p className="px-2 py-1.5 text-[13px] text-ink-soft">{t.noMatch}</p>}
    </div>
  );
}
