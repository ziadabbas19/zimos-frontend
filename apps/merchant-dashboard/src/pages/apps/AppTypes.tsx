import type { ReactNode } from "react";
import { cn } from "@store-builder/ui";
import type { IconComponent } from "@/components/icons";
import { numberFormat } from "@/lib/numbers";

export interface AppType<T extends string> {
  value: T;
  label: string;
  icon: IconComponent;
  count: number;
}

/**
 * The kinds of app, down the side of the library: an icon, the kind and how
 * many are in it. Drawn as the settings' own list is (SettingsLayout), and it
 * stays under the toolbar while the apps scroll. `lead` are the lists that are
 * not a kind (all of them, the store's own), over a hairline.
 */
export function AppTypes<T extends string>({ label, lead, types, value, onChange, className }: { label: string; lead: AppType<T>[]; types: AppType<T>[]; value: T; onChange: (value: T) => void; className?: string }): ReactNode {
  const row = ({ value: id, label: name, icon: Icon, count }: AppType<T>) => {
    const selected = id === value;
    return (
      <li key={id}>
        <button
          type="button"
          aria-current={selected ? "true" : undefined}
          onClick={() => onChange(id)}
          className={cn(
            "flex h-11 w-full cursor-pointer items-center gap-3 rounded-[var(--radius)] px-3 text-start text-sm font-medium transition-[background-color,color,scale] duration-150",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100",
            selected ? "bg-primary font-semibold text-primary-foreground" : "text-ink hover:bg-paper-sunken"
          )}
        >
          <Icon className={cn("size-5 shrink-0", !selected && "text-ink-soft")} strokeWidth={selected ? 2.25 : 1.75} aria-hidden />
          <span className="min-w-0 flex-1 truncate">{name}</span>
          <span className={cn("tabular text-[13px] font-normal", selected ? "text-primary-foreground" : "text-ink-soft")}>{numberFormat().format(count)}</span>
        </button>
      </li>
    );
  };
  return (
    <nav aria-label={label} data-slot="app-types" className={cn("rounded-[var(--radius-card)] border border-line bg-paper-raised p-2 shadow-[var(--shadow-card)]", className)}>
      <ul className="flex flex-col gap-0.5">{lead.map(row)}</ul>
      <ul className="mt-2 flex flex-col gap-0.5 border-t border-line pt-2">{types.map(row)}</ul>
    </nav>
  );
}
