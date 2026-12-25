import { createContext, useContext, useId, useState, type ComponentType, type ReactNode } from "react";
import { cn } from "@store-builder/ui";
import { HelpMark } from "@/components/HelpMark";
import { IconCaretDown, IconCaretRight, IconCheck } from "@/components/icons";

/**
 * The small pieces the theme panel and the header / footer / announcement
 * panels are built from, so the two read as one inspector: a compact titled
 * block, a switch row, a choice card, a round icon button.
 *
 * Structure only. Their material — translucent fills, the lit rim, the brand
 * fill on what is chosen — is the `[theme]` block of glass/editor.css; without
 * the glass layer they stand on the solid classes here.
 */

/** A pressable card that is one choice among several: a preset, a theme, a font pair. */
export const lookCardClass =
  "zimos-look-card relative cursor-pointer overflow-hidden rounded-[0.875rem] bg-paper-raised text-start ring-1 ring-line " +
  "transition-[scale,box-shadow] duration-[var(--dur-fade)] ease-[var(--ease-out)] hover:ring-line-strong " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary active:scale-[0.97] " +
  "aria-checked:ring-2 aria-checked:ring-primary aria-pressed:ring-2 aria-pressed:ring-primary " +
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-60 aria-disabled:active:scale-100 motion-reduce:transition-none";

/** A round, quiet icon button: 36px with a pointer, 44px under a finger. */
export const lookIconButtonClass =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft " +
  "transition-[scale,background-color,color] duration-[var(--dur-fade)] ease-[var(--ease-out)] hover:bg-wash/6 hover:text-ink " +
  "focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 " +
  "disabled:hover:bg-transparent disabled:active:scale-100 pointer-coarse:size-11 motion-reduce:transition-none";

/** A text-only action under a list («رجع الروابط الأساسية»): a full-height target on touch. */
export const lookTextButtonClass =
  "inline-flex min-h-8 cursor-pointer items-center rounded-full text-sm font-medium text-primary underline-offset-4 hover:underline " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11";

/**
 * The page of the look panel a block sits on, by its title; null anywhere else.
 * On a page a block no longer folds, its explanation waits behind a question
 * mark, and one that says the page's own title again leaves it out.
 */
export const LookPageContext = createContext<string | null>(null);

/** One entry of the look panel's menu: it opens a page. `end` shows what is chosen now. */
export function LookRow({
  icon: Icon,
  label,
  end,
  autoFocus,
  onClick,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  end?: ReactNode;
  autoFocus?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      autoFocus={autoFocus}
      onClick={onClick}
      className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[0.75rem] px-2 text-start text-sm font-medium text-ink transition-colors duration-[var(--dur-fade)] ease-[var(--ease-out)] hover:bg-wash/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
    >
      <Icon className="size-5 shrink-0 text-ink-soft" aria-hidden />
      <span className="min-w-0 flex-1 break-words">{label}</span>
      {end}
      <IconCaretRight className="size-4 shrink-0 text-ink-soft rtl:-scale-x-100" aria-hidden />
    </button>
  );
}

/** Rows of the look panel's menu under one name. */
export function LookGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="border-b border-line px-[calc(var(--look-gutter,1rem)-0.5rem)] py-2 last:border-b-0">
      {title && <h3 className="px-2 pt-1 pb-0.5 text-[13px] font-medium text-ink-soft">{title}</h3>}
      {children}
    </section>
  );
}

/**
 * One block of a panel: a title, an optional action at the end of the title's
 * line, an optional hint, then the controls. A titled block folds away under
 * its title, so a long panel can be read group by group; `defaultOpen` says how
 * it starts. Blocks are separated by a hairline; the gutter comes from
 * `--look-gutter` (set by the panel's root, so the same block sits in the
 * inspector and in a phone sheet).
 */
export function LookBlock({
  title,
  hint,
  action,
  className,
  defaultOpen = true,
  children,
}: {
  title?: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const page = useContext(LookPageContext);
  const shell = cn("border-b border-line px-[var(--look-gutter,1rem)] py-3 last:border-b-0", className);
  const body = (
    <>
      {hint && <p className="text-sm leading-6 text-ink-soft">{hint}</p>}
      {children}
    </>
  );
  if (page !== null) {
    return (
      <section data-slot="look-block" className={cn(shell, "space-y-3 py-4")}>
        {title && title !== page && (
          <div className="flex items-center gap-1.5">
            <h4 className="min-w-0 text-sm font-semibold break-words text-ink">{title}</h4>
            {hint && <HelpMark>{hint}</HelpMark>}
            {action && <span className="ms-auto">{action}</span>}
          </div>
        )}
        {children}
      </section>
    );
  }
  if (!title) {
    return (
      <section data-slot="look-block" className={cn(shell, "space-y-3 py-4")}>
        {action}
        {body}
      </section>
    );
  }
  return (
    <details data-slot="look-block" open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className={cn(shell, "group/block")}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-[0.5rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        <h3 className="min-w-0 text-base leading-6 font-semibold break-words text-ink">{title}</h3>
        {/* Pressing the mark explains the block; it does not open or close it. */}
        <span className="flex min-w-0 flex-1 items-center" onClick={(e) => hint && (e.target as Element).closest("button") && e.preventDefault()}>
          {hint && <HelpMark>{hint}</HelpMark>}
        </span>
        {action}
        <IconCaretDown className="size-4 shrink-0 text-ink-soft transition-transform duration-[var(--dur-fade)] group-open/block:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <div className="space-y-3 pt-2 pb-1">{children}</div>
    </details>
  );
}

/** The mark on a chosen card: a small round check in the brand fill. */
export function LookCheck({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "zimos-look-check flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground",
        className
      )}
    >
      <IconCheck className="size-3" aria-hidden />
    </span>
  );
}

/**
 * A setting that is on or off: the label fills the row and the switch sits at
 * its end, so the whole 44px row is the target. A native checkbox underneath
 * (role="switch"): Space toggles it, and the knob moves by transform alone.
 */
export function SwitchRow({
  label,
  hint,
  checked,
  onChange,
  strong = false,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  /** A block's own on/off (the announcement bar): the label is set like a title. */
  strong?: boolean;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span id={`${id}-label`} className={cn("text-sm text-ink", strong && "font-semibold")}>
            {label}
          </span>
          {hint && <HelpMark>{hint}</HelpMark>}
        </span>
      </span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-labelledby={`${id}-label`}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className={cn(
          "zimos-look-switch relative h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-line-strong",
          "transition-colors duration-[var(--dur-fade)] ease-[var(--ease-out)] checked:bg-primary",
          "before:absolute before:start-0.5 before:top-0.5 before:size-5 before:rounded-full before:bg-white before:shadow-sm before:content-['']",
          "before:transition-transform before:duration-[var(--dur-pop)] before:ease-[var(--ease-pop)]",
          "checked:before:translate-x-4 rtl:checked:before:-translate-x-4",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          "motion-reduce:transition-none motion-reduce:before:transition-none"
        )}
      />
    </label>
  );
}
