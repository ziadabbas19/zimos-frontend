import type { ReactNode } from "react";
import { cn } from "@store-builder/ui";
import { BoardEmpty } from "@/components/board";
import { ViewLink } from "@/components/ViewLink";

export interface PanelRow {
  key: string;
  label: ReactNode;
  /** A quieter line under the label. */
  note?: ReactNode;
  /** One for each heading after the first, in their order. */
  cells: ReactNode[];
  /** How much of the largest row this one is, 0 to 1: a thin bar under its label. */
  share?: number;
  to?: string;
}

/** A table of the Home page: names on one side, figures on the other, the last figure the one to read. */
export function PanelTable({ caption, head, rows, empty }: { caption: string; head: string[]; rows: PanelRow[]; empty: string }) {
  if (rows.length === 0) return <BoardEmpty>{empty}</BoardEmpty>;
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-y border-line bg-paper-sunken/50 text-xs text-ink-soft">
          {head.map((name, i) => (
            <th key={name} scope="col" className={cn("px-2 py-2 font-medium whitespace-nowrap first:ps-4 last:pe-4", i === 0 ? "text-start" : "text-end")}>
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className="border-b border-line last:border-b-0 hover:bg-paper-sunken/60">
            {/* The name takes what the figures leave, and is cut there: a long one never widens the page. */}
            <th scope="row" className="w-full max-w-0 px-2 py-2.5 ps-4 text-start font-normal">
              <span className="block truncate font-medium text-ink">
                {row.to ? (
                  <ViewLink to={row.to} className="rounded hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
                    {row.label}
                  </ViewLink>
                ) : (
                  row.label
                )}
              </span>
              {row.note && <span className="block truncate text-xs leading-5 font-normal text-ink-soft">{row.note}</span>}
              {row.share !== undefined && (
                <span aria-hidden className="mt-1.5 block h-1 rounded-full bg-primary/10">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, row.share * 100))}%` }} />
                </span>
              )}
            </th>
            {row.cells.map((cell, i) => (
              <td
                key={i}
                className={cn("px-2 py-2.5 text-end whitespace-nowrap tabular-nums last:pe-4", i === row.cells.length - 1 ? "font-semibold text-ink" : "text-ink-soft")}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
