import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button, Card, cn, ZLoader } from "@store-builder/ui";
import { dashboardSetupGuide, funnelsList, insightsGetOverview, type Order } from "@store-builder/api-client";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { apiClient } from "@/lib/apiClient";
import { fetchOrderStats } from "@/lib/orderStats";
import { isPermissionError } from "@/lib/errors";
import { formatMoney } from "@/lib/format";
import { rangeWindows, type AnalyticsPair } from "@/lib/analytics";
import { warm } from "@/lib/requestCache";
import { fetchAnalyticsPair, takePrefetchedAnalyticsSummary } from "@/lib/analyticsPrefetch";
import { canViewAnalytics } from "@/lib/analyticsAccess";
import { HomePanels, useHomePanelIds } from "@/pages/home/HomePanels";
import { NeedsYou } from "@/pages/home/NeedsYou";
import { PANEL_ROWS } from "@/pages/home/PanelBody";
import { HOME_RANGE, PeriodControls, StoreChart, useStorePeriod, windowOf } from "@/pages/home/StoreOverview";
import { SetupGuideCard } from "@/pages/home/SetupGuideCard";
import { SoldOutSellers } from "@/pages/home/SoldOutSellers";
import { StoreHealth } from "@/pages/home/StoreHealth";
import { QuickActions } from "@/pages/home/QuickActions";
import { LockedOrdersBanner } from "@/components/OrdersLock";
import { PushPrompt } from "@/components/push/PushPrompt";
import { fmt, useCommon, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    home: "Home",
    loadError: "Couldn't load your store stats right now.",
    empty: "No orders yet.",
    totalOrders: "Total orders",
    totalRevenue: "Total revenue",
    awaitingConfirmation: "Awaiting confirmation",
    unfulfilled: "Unfulfilled",
    basedOnRecent: "Based on the most recent {count} orders",
  },
  ar: {
    home: "الرئيسية",
    loadError: "تعذّر تحميل إحصائيات متجرك الآن.",
    empty: "لا توجد طلبات بعد.",
    totalOrders: "إجمالي الطلبات",
    totalRevenue: "إجمالي الإيرادات",
    awaitingConfirmation: "بانتظار التأكيد",
    unfulfilled: "غير مُنفّذة",
    basedOnRecent: "بناءً على أحدث {count} طلب",
  },
} satisfies Messages;

/**
 * The store at a glance, sales first: with analytics.view the period's chart
 * opens the page (StoreChart), then what stops shoppers buying (StoreHealth),
 * the setup guide while the store has no order, what waits (NeedsYou,
 * SoldOutSellers), the tables this member chose (HomePanels) and the
 * shortcuts. The store's own look and editor are the menu's (Store editor). Every other number is Analytics' to show. Without it — a role that
 * can't read analytics, or a custom role the server refuses — the work comes
 * first and the order roll-up this page always showed after it. The confirmation
 * queue count comes from the queue itself in both cases.
 */
export function DashboardHomePage() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = useWorkspaceId();
  const t = useT(STRINGS);
  const common = useCommon();
  const analyticsAllowed = canViewAnalytics(currentWorkspace?.role);

  // Null: analytics are not available to this role, so the fallback shows.
  const summary = useAsync<AnalyticsPair | null>(
    () =>
      analyticsAllowed
        ? (takePrefetchedAnalyticsSummary(workspaceId, "30d") ?? fetchAnalyticsPair(workspaceId, "30d")).catch((err) => {
            if (isPermissionError(err)) return null;
            throw err;
          })
        : Promise.resolve(null),
    [workspaceId, analyticsAllowed]
  );
  const analytics = summary.data;
  const withAnalytics = Boolean(analytics);
  const starting = analytics?.current.orders.placed === 0;
  const period = useStorePeriod(withAnalytics);

  // Awaiting = not finished yet: waiting for a call, or someone on it.
  const queue = useAsync(
    () =>
      apiClient
        .getConfirmationQueueCounts(workspaceId)
        .then((counts) => counts.pending + counts.inProgress)
        .catch(() => null),
    [workspaceId]
  );

  // Only once analytics are known to be unavailable: this walks the order list.
  const legacy = useAsync(
    () => (summary.loading || withAnalytics ? Promise.resolve(null) : fetchOrderStats(workspaceId)),
    [workspaceId, summary.loading, withAnalytics]
  );

  // With the summary, not after it: the tables only show once the summary is
  // here. Not at all for a member who took the recent orders off the page.
  const { ids: panelIds } = useHomePanelIds();
  const withRecent = analyticsAllowed && panelIds.includes("recent_orders");
  const recent = useAsync<Order[] | null>(
    () => (withRecent ? apiClient.listOrders(workspaceId, { limit: PANEL_ROWS }).then((page) => page.orders, () => null) : Promise.resolve(null)),
    [workspaceId, withRecent]
  );

  // What the overview's parts (SetupGuideCard, useStorePeriod on its first
  // range) read once the summary is here, read with it: the same paths, so
  // each part's own read finds the answer kept (lib/requestCache `warm`).
  useEffect(() => {
    if (!analyticsAllowed || !workspaceId) return;
    warm(() => {
      void dashboardSetupGuide(apiClient, workspaceId).catch(() => undefined);
      void funnelsList(apiClient, workspaceId).catch(() => undefined);
      void insightsGetOverview(apiClient, workspaceId, {
        ...rangeWindows(HOME_RANGE).current,
        compare: "previous",
        funnelId: undefined,
      }).catch(() => undefined);
    });
  }, [workspaceId, analyticsAllowed]);

  const loading = summary.loading || (!withAnalytics && legacy.loading);
  const error = summary.error ?? (!withAnalytics ? legacy.error : null);
  // The chart's place is kept while it loads, so the work under it does not jump.
  const status = loading ? (
    <div className={cn("flex items-center justify-center text-ink-soft", analyticsAllowed ? "min-h-[22rem]" : "min-h-[7rem]")}>
      <ZLoader />
    </div>
  ) : error ? (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm text-ink-soft">{t.loadError}</p>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          void summary.refresh();
          void queue.refresh();
          if (!withAnalytics) void legacy.refresh();
        }}
      >
        {common.retry}
      </Button>
    </div>
  ) : null;

  return (
    <div className="min-w-0 max-w-6xl">
      {/* Device notifications in one press (VITE_PUSH_ENABLED); here only, never on other pages. */}
      <PushPrompt className="mb-6" />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold text-ink">{currentWorkspace?.name ?? t.home}</h1>
          {/* Its line is held while the period is on its way, so nothing under it moves. */}
          {analytics && <p className="mt-0.5 min-h-5 text-[13px] leading-5 text-ink-soft">{windowOf(period)}</p>}
        </div>
        {analytics && <PeriodControls period={period} />}
      </div>
      {/* Sales first: the period's chart opens the page, whatever else waits under it. */}
      {analyticsAllowed && (status || analytics) && <div className="mt-6">{status ?? <StoreChart period={period} />}</div>}
      {analytics && <StoreHealth className="mt-3" />}
      {/* A store with no orders yet still has its steps, under the numbers they will move. */}
      {starting && <SetupGuideCard className="mt-4" />}
      <NeedsYou className="mt-4" />
      {analytics && !starting && <SoldOutSellers className="mt-3" />}
      {/* Orders whose customer details are hidden until the store renews or tops up. */}
      <LockedOrdersBanner className="mt-6" />
      {analytics && <HomePanels period={period} recent={recent.loading ? undefined : recent.data} className="mt-10" />}
      <QuickActions awaiting={queue.data ?? null} />

      {!analytics && (
        <div className="mt-6">
          {!analyticsAllowed && status ? (
            status
          ) : legacy.data && legacy.data.totalOrders === 0 ? (
            <div className="rounded-[var(--radius-card)] border border-dashed border-line px-6 py-10 text-center text-sm text-ink-soft">
              {t.empty}
            </div>
          ) : legacy.data ? (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <LegacyStatCard label={t.totalOrders} value={legacy.data.totalOrders} />
                <LegacyStatCard label={t.totalRevenue} value={formatMoney(legacy.data.totalRevenue, legacy.data.currency)} />
                <LegacyStatCard label={t.awaitingConfirmation} value={queue.data ?? "—"} to="/confirmation-queue" />
                <LegacyStatCard label={t.unfulfilled} value={legacy.data.unfulfilledCount} to="/orders" />
              </div>
              {legacy.data.reachedCap && (
                <p className="mt-2 text-xs text-ink-soft">{fmt(t.basedOnRecent, { count: legacy.data.cap })}</p>
              )}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}

function LegacyStatCard({ label, value, to }: { label: string; value: ReactNode; to?: string }) {
  const card = (
    <Card className={to ? "h-full p-4 transition-colors hover:border-primary/40" : "h-full p-4"}>
      <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-2xl font-medium text-ink">{value}</p>
    </Card>
  );
  return to ? (
    <Link to={to} className="block">
      {card}
    </Link>
  ) : (
    card
  );
}
