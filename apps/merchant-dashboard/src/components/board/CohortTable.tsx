import { useState, type CSSProperties } from "react";
import { cn } from "@store-builder/ui";
import { BoardEmpty } from "./BoardCard";
import "./board.css";

export interface CohortTableRow {
  cohort: string;
  /** «يناير 2026» */
  label: string;
  size: number;
  /** The share that ordered again in month 1, 2, …; a month still ahead is left out. */
  retention: Array<number | null>;
}

export interface CohortTableProps {
  rows: CohortTableRow[];
  /** Every cohort together, on top. */
  all?: { size: number; retention: Array<number | null> };
  labels: { caption: string; cohort: string; customers: string; month: string; all: string; empty: string };
  /** What a cell means in a sentence: "0% of the customers of Jan 2026 ordered again in month 1". */
  describe: (row: string, month: number, rate: string) => string;
  formatCount: (value: number) => string;
  formatRate: (value: number | null) => string;
}

// Solid only once cells slide under it: at rest the glass of the card shows through.
const ROW_HEAD = "sticky start-0 z-[1] group-data-[scrolled=true]/cohorts:bg-paper-raised pe-3 text-start text-xs whitespace-nowrap";

/** Monthly cohorts by first order against the months after it: the deeper the blue, the more came back. */
export function CohortTable({ rows, all, labels, describe, formatCount, formatRate }: CohortTableProps) {
  const [scrolled, setScrolled] = useState(false);
  const months = Math.max(0, ...rows.map((row) => row.retention.length));
  if (rows.length === 0 || months === 0) return <BoardEmpty>{labels.empty}</BoardEmpty>;
  // One scale for every cell: a store whose best month is 4% still sees its shape.
  const best = Math.max(1, ...rows.flatMap((row) => row.retention.map((v) => v ?? 0)));

  const line = (key: string, label: string, size: number, retention: Array<number | null>, strong = false) => (
    <tr key={key}>
      <th scope="row" className={cn(ROW_HEAD, "text-ink", strong ? "font-semibold" : "font-medium")}>
        {label}
      </th>
      <td className="pe-3 text-end text-xs text-ink-soft tabular-nums">{formatCount(size)}</td>
      {Array.from({ length: months }, (_, i) => {
        const value = retention[i] ?? null;
        if (value === null) return <td key={i} />;
        const depth = Math.min(1, value / best);
        const text = formatRate(value);
        // Text turns white where the blue is deep enough to hold it.
        const deep = depth > 0.6;
        return (
          <td
            key={i}
            title={describe(label, i + 1, text)}
            style={{ "--depth": depth } as CSSProperties}
            className={cn(
              "h-9 min-w-14 rounded-md text-center text-xs tabular-nums",
              value === 0 ? "bg-paper-sunken text-ink" : deep ? "board-heat-deep font-medium text-white" : "board-heat text-ink"
            )}
          >
            {text}
          </td>
        );
      })}
    </tr>
  );

  return (
    // Wider than a phone: it scrolls inside its card, the months' names staying put.
    // `relative` keeps the hidden words of the header inside it; without it they widen the page.
    <div
      className="group/cohorts relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-primary"
      data-scrolled={scrolled}
      onScroll={(e) => setScrolled(e.currentTarget.scrollLeft !== 0)}
      tabIndex={0}
      role="region"
      aria-label={labels.caption}
    >
      <table className="w-full border-separate border-spacing-0.5">
        <caption className="sr-only">{labels.caption}</caption>
        <thead>
          <tr className="text-xs text-ink-soft">
            <th scope="col" className={cn(ROW_HEAD, "pb-1 font-medium")}>
              {labels.cohort}
            </th>
            <th scope="col" className="pe-3 pb-1 text-end font-medium">
              {labels.customers}
            </th>
            {Array.from({ length: months }, (_, i) => (
              <th key={i} scope="col" className="pb-1 text-center font-medium whitespace-nowrap">
                <span className="sr-only">{labels.month} </span>
                {formatCount(i + 1)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {all && line("all", labels.all, all.size, all.retention, true)}
          {rows.map((row) => line(row.cohort, row.label, row.size, row.retention))}
        </tbody>
      </table>
    </div>
  );
}
