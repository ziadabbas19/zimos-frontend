import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@store-builder/ui";
import type { ComparePoint } from "@/components/charts";
import { labelIndexes, signedTicks, smoothPath, useWidth } from "./plot";
import "./board.css";

/** A day with nothing to work its figure out from (no parcel ended, so no delivery rate) is null: the line passes over it. */
export type PlotPoint = Omit<ComparePoint, "value"> & { value: number | null };

export interface LinePlotProps {
  points: PlotPoint[];
  format: (value: number) => string;
  /** Shorter figures for the axis ("12K"). */
  formatAxis?: (value: number) => string;
  /** What is drawn, in a few words: the plot's name for a screen reader. */
  summary: string;
  currentLabel: string;
  previousLabel: string;
  height?: number;
  className?: string;
}

const TOP = 14;
const BOTTOM = 24;
/** Of what happened at one point, how many are read out before the rest is a number. */
const MARKS = 4;

/**
 * This period against the one before it: a solid line over a wash, and the
 * comparison dashed. A last day that is not over yet is dotted, so that a
 * morning's figure is not read as a fall. Drawn in real pixels; its colours are the `--plot-*`
 * properties of board.css. A finger or the mouse reads any point, and so do
 * the arrow keys; the same figures are in a table for a screen reader. A loss
 * goes under the line of zero.
 */
export function LinePlot({ points, format, formatAxis = format, summary, currentLabel, previousLabel, height = 220, className }: LinePlotProps) {
  const id = useId();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [picked, setPicked] = useState<number | null>(null);

  const max = Math.max(0, ...points.map((p) => Math.max(p.value ?? 0, p.previous ?? 0)));
  const min = Math.min(0, ...points.map((p) => Math.min(p.value ?? 0, p.previous ?? 0)));
  const ticks = signedTicks(min, max);
  const bottom = ticks[0];
  const top = ticks[ticks.length - 1] || (bottom < 0 ? 0 : 1);
  const axis = ticks.map(formatAxis);
  const start = Math.min(76, Math.max(...axis.map((text) => text.length)) * 6.6 + 12);
  const plotW = Math.max(40, width - start - 10);
  const plotH = height - TOP - BOTTOM;
  const floor = TOP + plotH;
  const last = points.length - 1;
  const x = (i: number) => start + (last > 0 ? (i * plotW) / last : plotW / 2);
  const y = (v: number) => floor - ((v - bottom) / (top - bottom)) * plotH;
  const zero = y(0);

  // Up to the last day that is over; the one still running follows it, dotted.
  const running = last > 1 && points[last].partial === true;
  const end = running ? last - 1 : last;
  const known = points.slice(0, end + 1).flatMap((p, i) => (p.value === null ? [] : [{ i, value: p.value }]));
  const read = known[known.length - 1];
  const now = running ? points[last].value : null;
  const line = smoothPath(known.map((p) => [x(p.i), y(p.value)] as const));
  const before = points.flatMap((p, i) => (p.previous === null ? [] : [[x(i), y(p.previous)] as const]));
  // The two end labels lie inside the plot, the others are centred on their day: room for one and a half of the longest.
  const longest = points.reduce((most, p) => Math.max(most, p.label.length), 0);
  const labels = labelIndexes(points.length, plotW, Math.max(72, longest * 6.4 * 1.5 + 12));
  const drawn = known.length > 1 && (max > 0 || min < 0);

  // A shorter range may arrive while a point is picked.
  const active = picked !== null && picked <= last ? picked : null;
  const point = active === null ? null : points[active];
  // The dot: under the finger; else on the last whole day, where the line is read to.
  const dot = active ?? (max > 0 || min < 0 ? (read?.i ?? null) : null);
  const dotValue = dot === null ? null : points[dot]?.value;

  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const px = event.clientX - event.currentTarget.getBoundingClientRect().left - start;
    if (last >= 0) setPicked(Math.min(last, Math.max(0, Math.round((px / plotW) * last))));
  };
  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (move && last >= 0) {
      event.preventDefault();
      setPicked(active === null ? (move > 0 ? 0 : last) : Math.min(last, Math.max(0, active + move)));
    } else if (event.key === "Escape") setPicked(null);
  };

  return (
    // A time axis runs left to right in Arabic too.
    <div ref={ref} dir="ltr" className={cn("board-plot relative w-full min-w-0", className)}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={summary}
        aria-describedby={point ? `${id}-tip` : undefined}
        tabIndex={0}
        // Up and down still scroll the page under a finger; sideways reads the line.
        className="block max-w-full touch-pan-y rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--plot-line)]"
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={() => setPicked(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setPicked(null)}
      >
        <defs>
          <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--plot-line)" stopOpacity={0.26} />
            <stop offset="55%" stopColor="var(--plot-line)" stopOpacity={0.08} />
            <stop offset="100%" stopColor="var(--plot-line)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((tick, i) => (
          <g key={tick}>
            <line x1={start} x2={start + plotW} y1={y(tick)} y2={y(tick)} stroke="var(--plot-grid)" strokeDasharray={tick === 0 ? undefined : "2 5"} />
            <text x={start - 8} y={y(tick) + 4} textAnchor="end" fontSize={12} fill="var(--plot-ink)" className="tabular-nums">
              {axis[i]}
            </text>
          </g>
        ))}
        {drawn && <path d={`${line} L${x(read.i).toFixed(1)},${zero.toFixed(1)} L${x(known[0].i).toFixed(1)},${zero.toFixed(1)} Z`} fill={`url(#${id}-wash)`} className="board-fade" />}
        {before.length > 1 && (
          <path data-slot="previous" d={smoothPath(before)} fill="none" stroke="var(--plot-previous)" strokeWidth={1.5} strokeDasharray="4 5" strokeLinecap="round" className="board-fade" />
        )}
        <path
          // Drawn again when the figures change.
          key={line}
          data-slot="current"
          d={line}
          pathLength={1}
          fill="none"
          stroke="var(--plot-line)"
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="board-draw"
        />
        {now !== null && read && (
          <line
            data-slot="running"
            x1={x(read.i)}
            y1={y(read.value)}
            x2={x(last)}
            y2={y(now)}
            stroke="var(--plot-line)"
            strokeWidth={2.25}
            strokeDasharray="0.1 5"
            strokeLinecap="round"
            className="board-fade"
          />
        )}
        {points.map(
          (p, i) =>
            p.marks && (
              // Larger where more happened, on the floor of the plot so that it hides no figure.
              <circle key={i} data-slot="mark" cx={x(i)} cy={floor} r={Math.min(6.5, 3.5 + p.marks.length * 0.75)} fill="var(--plot-mark)" stroke="var(--plot-surface)" strokeWidth={1.5} />
            )
        )}
        {point && active !== null && (
          <>
            <line x1={x(active)} x2={x(active)} y1={TOP} y2={floor} stroke="var(--plot-ink)" strokeOpacity={0.6} />
            {point.previous !== null && <circle cx={x(active)} cy={y(point.previous)} r={4} fill="var(--plot-surface)" stroke="var(--plot-previous)" strokeWidth={2} />}
          </>
        )}
        {dot !== null && typeof dotValue === "number" && (
          <g className={active === null ? "board-fade" : undefined}>
            <circle cx={x(dot)} cy={y(dotValue)} r={5} fill="var(--plot-line)" stroke="var(--plot-surface)" strokeWidth={2} />
          </g>
        )}
        {labels.map((i) => (
          <text key={i} x={x(i)} y={height - 6} fontSize={12} fill="var(--plot-ink)" textAnchor={last === 0 ? "middle" : i === 0 ? "start" : i === last ? "end" : "middle"}>
            {points[i].label}
          </text>
        ))}
      </svg>

      {point && active !== null && (
        <div
          id={`${id}-tip`}
          role="status"
          dir="auto"
          className={cn(
            "pointer-events-none absolute top-1 z-10 max-w-[80%] min-w-40 rounded-xl border border-line bg-paper-raised p-2.5 text-xs text-ink shadow-[var(--shadow-raised)]",
            active > last / 2 ? "left-1" : "right-1"
          )}
        >
          <TipRow name={point.label} value={point.value === null ? "—" : format(point.value)} />
          {point.previous !== null && <TipRow dashed name={point.previousLabel ?? previousLabel} value={format(point.previous)} />}
          {point.marks && (
            <ul className="mt-1.5 space-y-0.5 border-t border-line pt-1.5">
              {point.marks.slice(0, MARKS).map((mark, i) => (
                <li key={i} className="flex items-start gap-1.5 leading-5">
                  <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-ink-soft" />
                  <bdi className="min-w-0">{mark}</bdi>
                </li>
              ))}
              {point.marks.length > MARKS && <li className="ps-3.5 text-ink-soft">+{point.marks.length - MARKS}</li>}
            </ul>
          )}
        </div>
      )}

      {/* The wrapper is hidden, not the table: a table grows past the one pixel and would widen a phone's page. */}
      <div className="sr-only">
        <table>
          <caption>{summary}</caption>
          <thead>
            <tr>
              <td />
              <th scope="col">{currentLabel}</th>
              {before.length > 0 && <th scope="col">{previousLabel}</th>}
            </tr>
          </thead>
          <tbody>
            {points.map((p, i) => (
              <tr key={i}>
                <th scope="row">{p.marks ? `${p.label}: ${p.marks.join(", ")}` : p.label}</th>
                <td>{p.value === null ? "—" : format(p.value)}</td>
                {before.length > 0 && <td>{p.previous === null ? "—" : format(p.previous)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TipRow({ name, value, dashed }: { name: string; value: string; dashed?: boolean }) {
  return (
    <p className="flex items-center justify-between gap-4 leading-5 not-first:mt-1">
      <span className="flex items-center gap-1.5 text-ink-soft">
        <LineKey dashed={dashed} />
        {name}
      </span>
      <bdi className={cn("tabular-nums", dashed ? "text-ink-soft" : "font-semibold")}>{value}</bdi>
    </p>
  );
}

/** The stroke of a series beside its name. */
function LineKey({ dashed }: { dashed?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block w-4 shrink-0 border-t-2", dashed ? "border-dashed" : "", dashed ? "border-line-strong" : "border-primary")}
    />
  );
}

/** The names of the two lines, under a plot. */
export function PlotLegend({ currentLabel, previousLabel }: { currentLabel: string; previousLabel?: string | null }) {
  return (
    <ul className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs leading-5 text-ink-soft">
      <li className="inline-flex items-center gap-1.5">
        <LineKey />
        {currentLabel}
      </li>
      {previousLabel && (
        <li className="inline-flex items-center gap-1.5">
          <LineKey dashed />
          {previousLabel}
        </li>
      )}
    </ul>
  );
}
