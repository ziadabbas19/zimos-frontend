import { isValidElement, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Card, cn } from "@store-builder/ui";
import { useT } from "@/i18n/LocaleContext";
import { Change } from "@/components/board";
import { IconTile, type TileTone } from "@/components/IconTile";

const STRINGS = {
  en: { vsPrevious: "vs previous period", loading: "Loading…" },
  ar: { vsPrevious: "مقارنة بالفترة السابقة", loading: "جارٍ التحميل…" },
};

interface KpiCardProps {
  label: string;
  value: ReactNode;
  /** Change vs previous period, in basis points (250 = +2.5%). */
  deltaBasisPoints?: number | null;
  deltaLabel?: string;
  hint?: string;
  to?: string;
  icon?: ReactNode;
  /** The icon's colour, by what the figure is about (IconTile). */
  tone?: TileTone;
  /** The figure needs a look now (products that sold out): the one case where the icon is coloured. */
  alert?: boolean;
  className?: string;
  /** The card as a skeleton of its own shape while the figure loads, so nothing moves when the number arrives. */
  loading?: boolean;
  /** The period's values in order. Taken so a screen can pass them; the small chart is not drawn yet. */
  trend?: number[];
  /** Which direction is the good news. "down" for a return rate: a fall is green and a rise is red. */
  goodWhen?: "up" | "down";
}

/** One grey shape of the skeleton. */
function Bone({ className }: { className?: string }) {
  return <span aria-hidden data-slot="kpi-bone" className={cn("block max-w-full animate-pulse rounded-full bg-paper-sunken motion-reduce:animate-none", className)} />;
}

/** A figure's own text: a string, a number, or either inside one `<bdi>`. */
function textOf(value: ReactNode): string | null {
  if (isValidElement<{ children?: ReactNode }>(value)) return value.type === "bdi" ? textOf(value.props.children) : null;
  return typeof value === "string" || typeof value === "number" ? String(value) : null;
}

/** How wide a figure runs, in ems of the dashboard's font: a digit or a letter 0.7, a comma, a dot or a space 0.25. */
function widthInEms(text: string): number {
  let ems = 0;
  for (const char of text.replace(/[\u200e\u200f\u061c]/g, "")) ems += /[\s.,]/.test(char) ? 0.25 : 0.73;
  return ems;
}

/** A figure too long for its card is written smaller, whole and on one line, never past the card's edge. */
function figureSize(text: string): string {
  return `min(1.5rem, ${Math.floor(1000 / widthInEms(text)) / 10}cqi)`;
}

export function KpiCard({ label, value, deltaBasisPoints, deltaLabel, hint, to, icon, tone, alert = false, className, loading = false, goodWhen = "up" }: KpiCardProps) {
  const t = useT(STRINGS);
  const delta = deltaBasisPoints ?? null;
  const figure = textOf(value);
  const body = (
    <Card aria-busy={loading || undefined} className={cn("h-full min-h-24.5 gap-0 p-5 max-sm:p-3.5", to && "transition-colors hover:border-primary/40", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] leading-5 text-ink-soft">{label}</p>
        {icon && (
          <IconTile tone={tone} alert={alert} className="-mb-4.5 max-sm:-mb-2.5 max-sm:size-7.5 max-sm:[&>svg]:size-4">
            {icon}
          </IconTile>
        )}
      </div>
      {loading ? (
        <>
          <div className="mt-1 flex h-9 items-center">
            <Bone className="h-6 w-24" />
          </div>
          <Bone className="mt-2 h-3 w-28" />
          <span className="sr-only">{t.loading}</span>
        </>
      ) : (
        <div className="@container mt-1 flex min-h-8 items-center">
          <p data-slot="figure" className={cn("min-w-0 text-2xl font-semibold text-ink tabular-nums", figure && "whitespace-nowrap")} style={figure ? { fontSize: figureSize(figure) } : undefined}>
            {value}
          </p>
        </div>
      )}
      {loading ? null : delta !== null ? (
        <p className="mt-1 flex flex-wrap items-center gap-1 text-xs">
          {/* The same arrow and colours as every other figure's change, the board's and the home's. */}
          <Change pill percent={delta / 100} inverted={goodWhen === "down"} />
          <span className="text-ink-soft">{deltaLabel ?? t.vsPrevious}</span>
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-ink-soft">{hint}</p>
      ) : null}
    </Card>
  );
  return to ? (
    <Link to={to} className="block rounded-2xl">
      {body}
    </Link>
  ) : (
    body
  );
}
