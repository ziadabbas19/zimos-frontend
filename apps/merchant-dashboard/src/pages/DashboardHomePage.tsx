import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button, Card, cn, ZLoader } from "@store-builder/ui";
import { dashboardSetupGuide, funnelsList, insightsGetOverview, type InsightsOverview } from "@store-builder/api-client";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { apiClient } from "@/lib/apiClient";
import { fetchOrderStats } from "@/lib/orderStats";
import { isPermissionError } from "@/lib/errors";
import { HELP_CHAT_ENABLED } from "@/lib/features";
import { formatMoney } from "@/lib/format";
import { rangeWindows } from "@/lib/analytics";
import { warm } from "@/lib/requestCache";
import { canViewAnalytics } from "@/lib/analyticsAccess";
import { AssistantsCard, useAssistantsCard } from "@/pages/home/AssistantsCard";
import { HomeNumbers } from "@/pages/home/HomeNumbers";
import { LiveHead } from "@/pages/home/LiveHead";
import { HOME_RANGE, PeriodControls, useStorePeriod } from "@/pages/home/StoreOverview";
import { NeedsYou } from "@/pages/home/NeedsYou";
import { SetupGuideCard } from "@/pages/home/SetupGuideCard";
import { SoldOutSellers } from "@/pages/home/SoldOutSellers";
import { StoreHealth } from "@/pages/home/StoreHealth";
import { ZimosBanner } from "@/pages/home/ZimosBanner";
import { HelpHome } from "@/components/help/HelpHome";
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

/** The numbers of the page's first period, kept for useStorePeriod, which asks for them the same way. */
function readFirstPeriod(workspaceId: string): Promise<InsightsOverview | null> {
  let reading: Promise<InsightsOverview | null> = Promise.resolve(null);
  warm(() => {
    reading = insightsGetOverview(apiClient, workspaceId, {
      ...rangeWindows(HOME_RANGE).current,
      compare: "previous",
      funnelId: undefined,
    });
  });
  return reading.catch((err) => {
    if (isPermissionError(err)) return null;
    throw err;
  });
}

/**
 * The store at a glance. With analytics.view the period picker heads the page,
 * who is on the store now across from it with the globe behind them (LiveHead), then
 * what waits for the merchant (NeedsYou) and the four numbers this member chose (HomeNumbers) and, beside their days, Claude or ChatGPT working on the store (AssistantsCard). Around them only what
 * asks for something: what stops shoppers buying (StoreHealth), the setup
 * guide while the store has no order, best sellers that ran out
 * (SoldOutSellers). Under them Zimos's own word to the merchant (ZimosBanner)
 * and the help assistant, open on the page (HelpHome). Every list and table is Analytics' to show. Without it — a role that can't read
 * analytics, or a custom role the server refuses — the order roll-up this page
 * always showed, with the confirmation queue's own count.
 */
export function DashboardHomePage() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = useWorkspaceId();
  const t = useT(STRINGS);
  const common = useCommon();
  const analyticsAllowed = canViewAnalytics(currentWorkspace?.role);

  // The page's own numbers, on its first period: whether this member may read analytics, and whether the store has
  // orders yet, are in that one answer. Null: analytics are not available to this role, so the fallback shows.
  const summary = useAsync<InsightsOverview | null>(
    () => (analyticsAllowed ? readFirstPeriod(workspaceId) : Promise.resolve(null)),
    [workspaceId, analyticsAllowed]
  );
  const analytics = summary.data;
  const withAnalytics = Boolean(analytics);
  const starting = analytics?.metrics.orders.value === 0;
  const period = useStorePeriod(withAnalytics);
  const assistants = useAssistantsCard();

  // Both only once analytics are known to be unavailable. Awaiting = not finished yet: waiting for a call, or someone on it.
  const rollUp = !summary.loading && !withAnalytics;
  const queue = useAsync(
    () =>
      rollUp
        ? apiClient
            .getConfirmationQueueCounts(workspaceId)
            .then((counts) => counts.pending + counts.inProgress)
            .catch(() => null)
        : Promise.resolve(null),
    [workspaceId, rollUp]
  );

  // This walks the order list.
  const legacy = useAsync(
    () => (rollUp ? fetchOrderStats(workspaceId) : Promise.resolve(null)),
    [workspaceId, rollUp]
  );

  // What the page's parts (SetupGuideCard, StoreHealth, the funnel filter)
  // read once the numbers are here, read with them: the same paths, so each
  // part's own read finds the answer kept (lib/requestCache `warm`).
  useEffect(() => {
    if (!analyticsAllowed || !workspaceId) return;
    warm(() => {
      void dashboardSetupGuide(apiClient, workspaceId).catch(() => undefined);
      void funnelsList(apiClient, workspaceId).catch(() => undefined);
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
    <div className="relative isolate min-w-0 max-w-6xl">
      {/* Device notifications in one press (VITE_PUSH_ENABLED); here only, never on other pages. */}
      <PushPrompt className="mb-6" />
      <h1 className="sr-only">{currentWorkspace?.name ?? t.home}</h1>
      {/* Its line is held while the summary is on its way, so nothing under it moves. */}
      {analyticsAllowed && (status || analytics) && <LiveHead>{analytics && <PeriodControls period={period} />}</LiveHead>}
      {/* Once the page is there, so the numbers do not jump under it twice. */}
      {!loading && <NeedsYou className="mt-4" />}
      {analytics && <StoreHealth className="mt-4" />}
      {analyticsAllowed && (status || analytics) && <div className="mt-4">{status ?? <HomeNumbers period={period} aside={assistants ? <AssistantsCard /> : undefined} />}</div>}
      {/* A store with no orders yet still has its steps, under the numbers they will move. */}
      {starting && <SetupGuideCard className="mt-4" />}
      {analytics && !starting && <SoldOutSellers className="mt-4" />}
      {/* Orders whose customer details are hidden until the store renews or tops up. */}
      <LockedOrdersBanner className="mt-6" />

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

      <ZimosBanner starting={starting} className="mt-4" />
      {/* The assistant, with every topic's questions laid out (off unless VITE_HELP_CHAT_ENABLED). */}
      {HELP_CHAT_ENABLED && <HelpHome className="mt-4" />}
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
