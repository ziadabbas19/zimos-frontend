import { Suspense, useMemo, useState } from "react";
import { Button } from "@store-builder/ui";
import {
  funnelsDelete,
  funnelsList,
  funnelsPause,
  funnelsProblemsOf,
  funnelsPublish,
  funnelsResume,
  type FunnelDto,
  type FunnelStatus,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { formatMoney, formatPercentValue } from "@/lib/format";
import { percentToRatio, rangeWindows, type AnalyticsPeriod } from "@/lib/analytics";
import { canViewAnalytics } from "@/lib/analyticsAccess";
import { useViewNavigate } from "@/lib/viewTransition";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  IconChart,
  IconClick,
  IconCopy,
  IconDelete,
  IconExternal,
  IconEye,
  IconFunnels,
  IconLaunch,
  IconLink,
  IconOrders,
  IconPause,
  IconPlay,
  IconPlus,
  IconSearch,
  IconShare,
  IconWallet,
} from "@/components/icons";
import { RangeSwitch } from "@/components/RangeSwitch";
import { PageHeader } from "@/components/PageHeader";
import { DataState } from "@/components/DataState";
import { RefreshFailed } from "@/components/RefreshFailed";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import type { ContextMenuItem } from "@/components/ContextMenu";
import { EmptyState } from "@/components/EmptyState";
import { ChipRow, ListSheet, ListSkeleton, ListToolbar, type ChipItem } from "@/components/list";
import { useToast } from "@/components/Toast";
import { useIsCompact, useIsPhone } from "@/pages/returns/rowkit/useScreen";
import { fmt, useT } from "@/i18n/LocaleContext";
import { partialFunnelIdOf, useFunnelErrorMessage } from "./funnelErrors";
import { useStoreBaseUrl } from "@/lib/useStoreBaseUrl";
import { funnelPreviewUrl } from "./FunnelPublicLink";
import { FunnelDesk, FunnelRow } from "./list/FunnelRow";
import { FunnelStats, type FunnelStat } from "./list/FunnelStats";
import { ReadyFunnels } from "./list/ReadyFunnels";
import type { StarterAsk } from "./FunnelWizard";
import { FUNNEL_LIST_STRINGS } from "./list/funnelListStrings";
import { numberFormat } from "@/lib/numbers";
import { copyOrThrow } from "@/lib/clipboard";
import { lazyWindow, useAskedFor, useWarmWindow } from "@/lib/lazyWindow";

// The wizard brings the starters, and with them every block of the page editor: not needed to list funnels.
const FunnelWizardSheet = lazyWindow(() => import("./FunnelWizard").then((m) => m.FunnelWizardSheet));
const FunnelShareDialog = lazyWindow(
  () => import("./FunnelWizard").then((m) => m.FunnelShareDialog),
  ({ funnel }) => funnel !== null
);

type StatusFilter = "all" | FunnelStatus;
const STATUS_ORDER: FunnelStatus[] = ["published", "draft", "paused"];

/**
 * /funnels on the list pattern: the header with "New funnel", four compact
 * stat cards, one toolbar (search by name), the statuses as chips with their
 * counts, then the funnels: a card each on a phone, a sheet of rows on a wide
 * screen. A row opens the editor; "…", a right-click or a long press holds
 * the rest.
 *
 * Nothing here changes what is saved or who may do it: the same calls as the
 * table this replaced, and the link of a funnel is still the store's own
 * (FunnelPublicLink). Search and the status chips narrow the list in the
 * browser: the endpoint returns every funnel at once.
 */
export function FunnelsPage() {
  const workspaceId = useWorkspaceId();
  const navigate = useViewNavigate();
  const toast = useToast();
  const t = useT(FUNNEL_LIST_STRINGS);
  const describeError = useFunnelErrorMessage();
  const compact = useIsCompact();
  const phone = useIsPhone();
  const list = useAsync(() => funnelsList(apiClient, workspaceId), [workspaceId]);
  const storeBase = useStoreBaseUrl();

  const [creating, setCreating] = useState(false);
  const [starter, setStarter] = useState<StarterAsk | null>(null);
  const [deleting, setDeleting] = useState<FunnelDto | null>(null);
  const [sharing, setSharing] = useState<FunnelDto | null>(null);
  const wizardNeeded = useAskedFor(creating);
  const shareNeeded = useAskedFor(sharing !== null);
  useWarmWindow(FunnelWizardSheet);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const funnels = useMemo(() => list.data ?? [], [list.data]);
  const reload = () => list.refresh({ silent: true });

  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return funnels.filter(
      (f) => (status === "all" || f.status === status) && (!q || f.name.toLocaleLowerCase().includes(q) || (f.subdomain ?? "").toLocaleLowerCase().includes(q))
    );
  }, [funnels, query, status]);
  const filtered = query.trim() !== "" || status !== "all";

  // Funnel stats need analytics.view; a role without it gets dashes and one sentence, not a 403.
  const { currentWorkspace } = useWorkspace();
  const analyticsAllowed = canViewAnalytics(currentWorkspace?.role);
  const [range, setRange] = useState<AnalyticsPeriod>("30d");
  const stats = useAsync(
    () =>
      analyticsAllowed ? apiClient.getFunnelAnalytics(workspaceId, rangeWindows(range).current) : Promise.resolve(null),
    [workspaceId, range, analyticsAllowed]
  );
  const statsById = new Map((stats.data?.funnels ?? []).map((row) => [row.id, row]));
  const currency = stats.data?.currency ?? "EGP";
  const totals = stats.data?.totals;
  const digits = numberFormat();
  const figure = (value: number | null | undefined, render: (v: number) => string) =>
    value === null || value === undefined ? null : <bdi dir="ltr">{render(value)}</bdi>;
  const statCards: FunnelStat[] = [
    { id: "visits", label: t.kpiVisits, icon: IconEye, value: figure(totals?.sessions, digits.format) },
    { id: "orders", label: t.kpiOrders, icon: IconOrders, value: figure(totals?.orders, digits.format) },
    { id: "revenue", label: t.kpiRevenue, icon: IconWallet, value: figure(totals?.revenue, (v) => formatMoney(v, currency)), hint: t.kpiRevenueHint },
    {
      id: "conversion",
      label: t.kpiConversion,
      icon: IconClick,
      value: figure(totals?.conversionRate, (v) => formatPercentValue(percentToRatio(v))),
      hint: t.kpiConversionHint,
    },
  ];
  /** Shown when the stats failed or aren't allowed: never a made-up number. */
  const noStatReason = !analyticsAllowed ? t.statsNoAccess : stats.error ? t.statsUnavailable : undefined;

  async function changeStatus(f: FunnelDto) {
    setBusyId(f.id);
    try {
      if (f.status === "published") {
        await funnelsPause(apiClient, workspaceId, f.id);
        // Pausing is undone by resuming: the same permission, the same call the menu makes.
        toast.undo(fmt(t.toastPaused, { name: f.name }), async () => {
          await funnelsResume(apiClient, workspaceId, f.id);
          await reload();
        });
      } else if (f.status === "paused") {
        await funnelsResume(apiClient, workspaceId, f.id);
        toast.undo(fmt(t.toastResumed, { name: f.name }), async () => {
          await funnelsPause(apiClient, workspaceId, f.id);
          await reload();
        });
      } else {
        await funnelsPublish(apiClient, workspaceId, f.id);
        toast.success(fmt(t.toastLive, { name: f.name }));
      }
      await reload();
    } catch (err) {
      const problems = funnelsProblemsOf(err);
      toast.error(problems.length > 0 ? fmt(t.toastPublishBlocked, { name: f.name, n: problems.length }) : describeError(err));
    } finally {
      setBusyId(null);
    }
  }

  async function duplicate(f: FunnelDto) {
    setBusyId(f.id);
    try {
      const { duplicateFunnel } = await import("./funnelAdapter");
      const copy = await duplicateFunnel(workspaceId, f.id, (name) => fmt(t.copySuffix, { name }));
      toast.success(fmt(t.toastDuplicatedAs, { name: copy.name }));
      navigate(`/funnels/${copy.id}`);
    } catch (err) {
      const partial = partialFunnelIdOf(err);
      if (partial) {
        toast.error(fmt(t.toastDuplicatePartial, { message: describeError(err) }));
        navigate(`/funnels/${partial}`);
      } else {
        toast.error(describeError(err));
        await reload();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function copyLink(url: string) {
    try {
      await copyOrThrow(url);
      toast.success(t.toastCopied);
    } catch {
      toast.error(t.toastCopyFailed);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await funnelsDelete(apiClient, workspaceId, deleting.id);
    } catch (err) {
      throw new Error(describeError(err));
    }
    toast.success(fmt(t.toastDeleted, { name: deleting.name }));
    setDeleting(null);
    await reload();
  }

  /** The row's menu: the same list for "…", a right-click and a long press. */
  function menuFor(f: FunnelDto): ContextMenuItem[] {
    const busy = busyId === f.id;
    // The store's own link (its connected domain, else the store address): null until there is one to open.
    const url = funnelPreviewUrl(storeBase, f);
    const items: ContextMenuItem[] = [];
    if (url) {
      items.push({ id: "preview", label: t.preview, icon: IconExternal, onSelect: () => void window.open(url, "_blank", "noopener,noreferrer") });
      items.push({ id: "copy-link", label: t.copyLink, icon: IconLink, onSelect: () => void copyLink(url) });
    }
    if (analyticsAllowed) items.push({ id: "report", label: t.report, icon: IconChart, onSelect: () => navigate(`/analytics/funnels/${f.id}`) });
    items.push({
      id: "status",
      label: f.status === "published" ? t.pause : f.status === "paused" ? t.resume : t.publish,
      icon: f.status === "published" ? IconPause : f.status === "paused" ? IconPlay : IconLaunch,
      disabled: busy,
      onSelect: () => void changeStatus(f),
    });
    items.push({ id: "duplicate", label: t.duplicate, icon: IconCopy, disabled: busyId !== null, onSelect: () => void duplicate(f) });
    items.push({ id: "share", label: t.shareCode, icon: IconShare, onSelect: () => setSharing(f) });
    items.push({ id: "delete", label: t.delete, icon: IconDelete, destructive: true, separatorBefore: true, onSelect: () => setDeleting(f) });
    return items;
  }

  const newFunnel = (
    <Button className="min-h-11 rounded-full px-5" onClick={() => setCreating(true)}>
      <IconPlus className="size-4" aria-hidden />
      {t.newFunnel}
    </Button>
  );

  const startFrom = (id: StarterAsk["id"]) => {
    setStarter({ id });
    setCreating(true);
  };

  const count = (s: FunnelStatus) => funnels.filter((f) => f.status === s).length;
  const statusLabels: Record<FunnelStatus, string> = { draft: t.statusDraft, published: t.statusPublished, paused: t.statusPaused };
  const chips: ChipItem<StatusFilter>[] = [
    { value: "all", label: t.all, count: funnels.length },
    ...STATUS_ORDER.map((s) => ({ value: s, label: statusLabels[s], count: count(s), tone: s === "paused" ? ("attention" as const) : ("default" as const) })),
  ];

  const lines = shown.map((f) => (
    <FunnelRow
      key={f.id}
      t={t}
      funnel={f}
      compact={compact}
      stepCount={f.stepCount}
      stats={statsById.get(f.id)}
      showStats={analyticsAllowed}
      currency={currency}
      menu={menuFor(f)}
      busy={busyId === f.id}
    />
  ));

  const firstLoad = list.loading && !list.data;
  const nothingYet = !firstLoad && !list.error && funnels.length === 0;

  return (
    <div className="max-w-6xl">
      <PageHeader
        title={t.title}
        // A phone keeps the first screen for the funnels: the sentence is for wider screens.
        description={phone ? undefined : t.description}
        actions={analyticsAllowed && !nothingYet ? <RangeSwitch value={range} onChange={setRange} /> : undefined}
        // The empty page offers it itself: one button, not the same one twice.
        primaryAction={nothingYet ? undefined : newFunnel}
      />

      <DataState
        loading={firstLoad}
        error={list.data ? null : list.error}
        onRetry={() => void list.refresh()}
        skeleton={
          <div className="flex flex-col gap-3">
            <FunnelStats stats={statCards} label={t.stats} loading />
            <ListSkeleton variant={compact ? "card" : "table"} rows={5} />
          </div>
        }
      >
        {nothingYet ? (
          <EmptyState
            icon={<IconFunnels aria-hidden />}
            title={t.emptyTitle}
            description={t.emptyBody}
            action={
              <Button className="min-h-11 rounded-full px-5" onClick={() => setCreating(true)}>
                <IconPlus className="size-4" aria-hidden />
                {t.emptyAction}
              </Button>
            }
          />
        ) : (
          <div className="flex min-w-0 flex-col gap-3">
            <ChipRow items={chips} value={status} onChange={setStatus} label={t.statuses} />
            <FunnelStats stats={statCards} label={t.stats} loading={analyticsAllowed && stats.loading && !stats.data} reason={noStatReason} />

            <RefreshFailed list={list} />
            {/* The search and its rows in one card, as on every list. */}
            <ListSheet tools={<ListToolbar search={{ value: query, onChange: setQuery, placeholder: t.searchPlaceholder, label: t.search }} />}>
              {shown.length === 0 ? (
                <EmptyState
                  icon={<IconSearch aria-hidden />}
                  title={t.noMatchTitle}
                  description={filtered ? t.noMatchBody : undefined}
                  action={
                    <Button
                      variant="outline"
                      className="min-h-11 rounded-full px-5"
                      onClick={() => {
                        setQuery("");
                        setStatus("all");
                      }}
                    >
                      {t.showAll}
                    </Button>
                  }
                />
              ) : compact ? (
                <ul aria-label={t.list} className="flex flex-col gap-2.5">
                  {lines}
                </ul>
              ) : (
                <FunnelDesk t={t} showStats={analyticsAllowed}>
                  {lines}
                </FunnelDesk>
              )}
            </ListSheet>
          </div>
        )}
        <ReadyFunnels onPick={startFrom} />
      </DataState>

      {/* Each mounted by its first opening, and kept: it slides away with what it held. */}
      <Suspense fallback={null}>
        {wizardNeeded && <FunnelWizardSheet open={creating} starter={starter} onOpenChange={setCreating} onCreated={(id) => navigate(`/funnels/${id}`)} />}
        {shareNeeded && <FunnelShareDialog funnel={sharing} onClose={() => setSharing(null)} />}
      </Suspense>

      <ConfirmDialog
        open={deleting !== null}
        title={deleting ? fmt(t.deleteTitle, { name: deleting.name }) : ""}
        description={t.deleteDescription}
        confirmLabel={t.deleteConfirm}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
