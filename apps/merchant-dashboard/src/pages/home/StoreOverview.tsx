import { useState } from "react";
import { funnelsList, insightsGetOverview, type InsightsDay, type InsightsOverview } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { rangeWindows, type AnalyticsPeriod } from "@/lib/analytics";
import { PeriodPicker } from "@/components/date/PeriodPicker";
import { IconReports } from "@/components/icons";
import { Select } from "@/components/Select";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    allStore: "Whole store",
    funnelFilter: "Store or funnel",
    allReports: "All reports",
  },
  ar: {
    allStore: "المتجر كله",
    funnelFilter: "المتجر أو مسار البيع",
    allReports: "كل التقارير",
  },
} satisfies Messages;

/** The range the page opens with: delivery takes days, so a week of orders has hardly ended yet. */
export const HOME_RANGE: AnalyticsPeriod = "30d";

/**
 * The period the page is read over (SPEC §15.1) and what it answered: one read
 * for every number on it (HomeNumbers). Nothing is asked until `enabled`.
 */
export function useStorePeriod(enabled: boolean) {
  const workspaceId = useWorkspaceId();
  const [range, setRange] = useState<AnalyticsPeriod>(HOME_RANGE);
  const [funnelId, setFunnelId] = useState("");

  const funnels = useAsync(() => (enabled ? funnelsList(apiClient, workspaceId).catch(() => []) : Promise.resolve([])), [workspaceId, enabled]);
  const overview = useAsync<InsightsOverview | null>(
    () =>
      enabled
        ? insightsGetOverview(apiClient, workspaceId, {
            ...rangeWindows(range).current,
            compare: "previous",
            funnelId: funnelId || undefined,
          })
        : Promise.resolve(null),
    [workspaceId, range, funnelId, enabled]
  );
  // The days before, for the chart's second line. The numbers do not wait for it, and stand without it.
  const before = useAsync<InsightsDay[] | null>(
    () =>
      enabled
        ? insightsGetOverview(apiClient, workspaceId, { ...rangeWindows(range).previous, compare: "none", funnelId: funnelId || undefined })
            .then((answer) => answer.series)
            .catch(() => null)
        : Promise.resolve(null),
    [workspaceId, range, funnelId, enabled]
  );
  return { range, setRange, funnelId, setFunnelId, funnels: funnels.data ?? [], overview, before: before.loading ? null : before.data };
}

export type StorePeriod = ReturnType<typeof useStorePeriod>;

/** The period and the store or funnel it is read for, at the head of the page. */
export function PeriodControls({ period }: { period: StorePeriod }) {
  const t = useT(STRINGS);
  const { range, setRange, funnelId, setFunnelId, funnels } = period;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <PeriodPicker showDays value={range} onChange={setRange} />
      {funnels.length > 0 && (
        <Select
          aria-label={t.funnelFilter}
          value={funnelId}
          onChange={(e) => setFunnelId(e.target.value)}
          className="h-9 w-auto max-w-[14rem] font-medium max-sm:min-w-0 max-sm:flex-1"
        >
          <option value="">{t.allStore}</option>
          {funnels.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
      )}
      <ViewLink
        to="/analytics"
        title={t.allReports}
        className="inline-flex h-9 items-center gap-1.5 rounded-[0.5rem] border border-line bg-paper-raised px-3 text-sm font-medium text-ink hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:h-11"
      >
        <IconReports aria-hidden strokeWidth={1.75} className="size-4 text-ink-soft" />
        {/* On a phone the icon alone, so the period and the funnel keep one line. */}
        <span className="max-sm:sr-only">{t.allReports}</span>
      </ViewLink>
    </div>
  );
}
