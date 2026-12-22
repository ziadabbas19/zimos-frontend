import type { ReactNode } from "react";
import { Card, cn } from "@store-builder/ui";
import { ViewLink } from "@/components/ViewLink";
import { Change } from "./Change";
import { smoothPath } from "./plot";
import "./board.css";

export interface StatCardProps {
  label: string;
  value: ReactNode;
  change?: number | null;
  inverted?: boolean;
  /** A line under the figure, in words: what is usual, say. */
  note?: string;
  /** The period's values in order, and the same of the comparison period. Decoration: the figure and its change say it in words. */
  spark?: number[];
  sparkPrevious?: number[] | null;
  /** The figure the row is read for: twice the width and a larger figure. */
  lead?: boolean;
  /** The report behind the number: the whole card opens it. */
  to?: string;
  className?: string;
}

const W = 96;
const H = 32;

function Spark({ values, previous }: { values: number[]; previous?: number[] | null }) {
  const max = Math.max(0, ...values, ...(previous ?? []));
  if (values.length < 2 || max === 0) return null;
  const line = (row: number[]) =>
    smoothPath(row.map((v, i) => [(i * W) / Math.max(1, row.length - 1), H - 2 - (Math.max(0, v) / max) * (H - 4)] as const));
  const stroke = { fill: "none", vectorEffect: "non-scaling-stroke", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const shape = line(values);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden data-slot="spark" className="board-plot h-8 w-20 shrink-0">
      {previous && previous.length > 1 && <path d={line(previous)} {...stroke} stroke="var(--color-line-strong)" strokeOpacity={0.55} strokeWidth={1.5} />}
      <path d={`${shape}L${W} ${H}L0 ${H}Z`} fill="var(--plot-line)" fillOpacity={0.1} />
      <path d={shape} {...stroke} stroke="var(--plot-line)" strokeWidth={2} />
    </svg>
  );
}

/** One number of the strip on top of the board: what it is, the figure, its change and its shape. */
export function StatCard({ label, value, change, inverted, note, lead, spark, sparkPrevious, to, className }: StatCardProps) {
  const body = (
    <Card
      data-slot="stat-card"
      className={cn("board-card h-full min-w-0 min-h-24.5 gap-0 p-4 max-sm:p-3", to && "transition-colors group-hover:border-primary/40 motion-reduce:transition-none", className)}
    >
      <p className="text-[13px] leading-5 font-medium text-ink-soft">{label}</p>
      {/* A card too narrow for both puts the shape under the figure: the figure is never cut in the middle. */}
      <div className="mt-1 flex flex-wrap items-end justify-between gap-x-2 gap-y-1">
        <div className="max-w-full">
          <p
            className={cn(
              "font-semibold tracking-tight [overflow-wrap:anywhere] text-ink",
              lead ? "text-[2rem] leading-10 max-sm:text-[1.75rem] max-sm:leading-9" : "text-2xl leading-8 max-sm:text-xl"
            )}
          >
            <bdi>{value}</bdi>
          </p>
          {change !== undefined && <Change percent={change} inverted={inverted} />}
          {note && <p className="text-xs leading-5 text-ink-soft">{note}</p>}
        </div>
        {/* Two to a row on a phone: the figure takes the width there. */}
        {spark && (
          <span className="ms-auto max-sm:hidden">
            <Spark values={spark} previous={sparkPrevious} />
          </span>
        )}
      </div>
    </Card>
  );
  return to ? (
    <ViewLink
      to={to}
      className="group block h-full min-w-0 rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {body}
    </ViewLink>
  ) : (
    body
  );
}
