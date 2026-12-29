import { useState } from "react";
import { funnelsList, insightsGetOverview, type InsightsOverview } from "@store-builder/api-client";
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
  return { range, setRange, funnelId, setFunnelId, funnels: funnels.data ?? [], overview };
}

export type StorePeriod = ReturnType<typeof useStorePeriod>;

/** The period and the store or funnel it is read for: items of the row at the head of the page (LiveHead). */
export function PeriodControls({ period }: { period: StorePeriod }) {
  const t = useT(STRINGS);
  const { range, setRange, funnelId, setFunnelId, funnels } = period;
  return (
    <>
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
    </>
  );
}

/** The way from the page's numbers to every report behind them, beside the live count (LiveHead). */
export function AllReportsLink() {
  const t = useT(STRINGS);
  return (
    <ViewLink
      to="/analytics"
      className="inline-flex h-9 items-center gap-1.5 rounded-[0.5rem] border border-line bg-paper-raised px-3 text-sm font-medium text-ink hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:h-11"
    >
      <IconReports aria-hidden strokeWidth={1.75} className="size-4 text-ink-soft" />
      {t.allReports}
    </ViewLink>
  );
}
