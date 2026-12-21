import { Change } from "./Change";

export interface ChartStep {
  key: string;
  label: string;
  sessions: number;
  /** Against the first step, in percent; null when nobody came. */
  rate: number | null;
  change?: number | null;
}

export interface StepsChartProps {
  steps: ChartStep[];
  formatCount: (value: number) => string;
  formatRate: (value: number | null) => string;
  /** Of the columns, in px. */
  height?: number;
}

/**
 * The way to an order as falling columns: how many sessions reached each
 * step and what share of all of them that is. The slope between two columns
 * is what was lost there.
 */
export function StepsChart({ steps, formatCount, formatRate, height = 150 }: StepsChartProps) {
  const top = Math.max(1, ...steps.map((step) => step.sessions));
  // A step somebody reached is never drawn as nobody.
  const share = (sessions: number) => (sessions > 0 ? Math.max(1.5, (sessions / top) * 100) : 0);
  return (
    <ol className="grid h-full" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((step, i) => {
        const here = share(step.sessions);
        const next = i < steps.length - 1 ? share(steps[i + 1].sessions) : null;
        return (
          <li key={step.key} className="flex min-w-0 flex-col border-s border-line first:border-s-0">
            <div className="flex-1 px-1.5 xl:px-2">
              <p className="text-xs leading-4 text-pretty text-ink-soft">{step.label}</p>
              <p className="mt-1 text-sm leading-6 font-semibold text-ink xl:text-base">
                <bdi>{formatRate(step.rate)}</bdi>
              </p>
              <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-soft">
                <bdi className="tabular-nums">{formatCount(step.sessions)}</bdi>
                {step.change !== undefined && <Change percent={step.change} />}
              </p>
            </div>
            <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-3 block w-full rtl:-scale-x-100" style={{ height }}>
              {next !== null && <polygon points={`62,${100 - here} 100,${100 - next} 100,100 62,100`} fill="var(--color-primary)" fillOpacity={0.12} />}
              <rect x="0" width="62" y={100 - here} height={here} fill="var(--color-primary)" />
            </svg>
          </li>
        );
      })}
    </ol>
  );
}
