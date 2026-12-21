import type { ReactNode } from "react";
import { cn } from "@store-builder/ui";
import { ViewLink } from "@/components/ViewLink";
import { BoardEmpty } from "./BoardCard";
import { Change } from "./Change";

export interface RankRow {
  key: string;
  label: ReactNode;
  value: number;
  /** The same row in the comparison period; null when nothing is compared. */
  previous?: number | null;
  /** The figure as it is read («1,250 ج.م»). */
  display: string;
  displayPrevious?: string;
  change?: number | null;
  /** Down is the good news for this figure. */
  inverted?: boolean;
  /** A few words after the label: «3 متبقية». */
  note?: string;
  to?: string;
}

export interface RankBarsProps {
  rows: RankRow[];
  /** Said when there are no rows. */
  empty: string;
  currentLabel: string;
  previousLabel: string;
  /** The length of a full bar. Default the largest value; 100 for a rate. */
  max?: number;
}

const size = (value: number, max: number) => `${value > 0 && max > 0 ? Math.min(100, Math.max(1.5, (value / max) * 100)) : 0}%`;

const NOW = "bg-linear-to-r from-primary to-[var(--color-cyan)] rtl:bg-linear-to-l";
const BEFORE = "bg-primary/25";

function Bar({ width, className }: { width: string; className: string }) {
  return <span data-slot="rank-bar" className={cn("block rounded-e-[4px]", className)} style={{ width }} />;
}

/** The largest rows of one list: each a bar for this period and, under it, a paler one for the comparison. */
export function RankBars({ rows, empty, currentLabel, previousLabel, max }: RankBarsProps) {
  if (rows.length === 0) return <BoardEmpty>{empty}</BoardEmpty>;
  const compared = rows.some((row) => row.previous !== null && row.previous !== undefined);
  const top = max ?? Math.max(...rows.map((row) => Math.max(row.value, row.previous ?? 0)));
  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.key} title={row.displayPrevious ? `${currentLabel}: ${row.display}\n${previousLabel}: ${row.displayPrevious}` : undefined}>
            <div className="flex items-baseline justify-between gap-3 text-[13px] leading-5">
              <span className="min-w-0 truncate text-ink">
                {row.to ? (
                  <ViewLink to={row.to} className="rounded hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
                    <bdi>{row.label}</bdi>
                  </ViewLink>
                ) : (
                  <bdi>{row.label}</bdi>
                )}
                {row.note && <span className="ms-1.5 text-xs text-ink-soft">{row.note}</span>}
              </span>
              <span className="flex shrink-0 items-baseline gap-2">
                <bdi className="font-semibold text-ink tabular-nums">{row.display}</bdi>
                {row.change !== undefined && <Change percent={row.change} inverted={row.inverted} />}
              </span>
            </div>
            <span aria-hidden className="mt-1.5 block space-y-0.5">
              <Bar width={size(row.value, top)} className={cn("h-2", NOW)} />
              {compared && <Bar width={size(row.previous ?? 0, top)} className={cn("h-1", BEFORE)} />}
            </span>
            {row.displayPrevious && (
              <span className="sr-only">
                {previousLabel}: {row.displayPrevious}
              </span>
            )}
          </li>
        ))}
      </ul>
      {compared && (
        <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs leading-5 text-ink-soft">
          {[
            [currentLabel, "bg-primary"],
            [previousLabel, BEFORE],
          ].map(([name, swatch]) => (
            <li key={name} className="inline-flex items-center gap-1.5">
              <span aria-hidden className={cn("size-2.5 rounded-[3px]", swatch)} />
              {name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
