import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IconButton } from "@/components/IconButton";
import { IconChecklist, IconDelete, IconEdit, IconHistory, IconLayers, IconLightning, IconMessage, IconPlus, IconRobot, IconWhatsApp } from "@/components/icons";
import { Button, cn } from "@store-builder/ui";
import {
  automationFlowsDelete,
  automationFlowsEnableTemplate,
  automationFlowsList,
  automationFlowsListRuns,
  automationFlowsListTemplates,
  automationFlowsUpdate,
  type AutomationFlowRule,
  type AutomationFlowRun,
  type AutomationFlowRunStatus,
  type AutomationFlowTemplate,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useErrorMessage } from "@/lib/errorMessages";
import { ApiError } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { fmt, useLocale, useT, textIn, type Messages } from "@/i18n/LocaleContext";
import { PageHeader } from "@/components/PageHeader";
import { DataState } from "@/components/DataState";
import { ListSkeleton } from "@/components/list";
import { DataTable } from "@/components/DataTable";
import { EmptyState } from "@/components/EmptyState";
import { FilterTabs } from "@/components/FilterTabs";
import { LoadMore } from "@/components/LoadMore";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Section } from "@/components/Section";
import { TextField } from "@/components/Field";
import { Switch } from "@/pages/marketing/kit/Switch";
import { Select } from "@/components/Select";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { SETUP_AT } from "@/lib/appPages";
import { AutomationFlow, TriggerTile } from "./AutomationFlow";
import { AUTOMATION_STRINGS, stepTypeLabel } from "./automationText";
import { RuleEditorDialog } from "./RuleEditorDialog";

/**
 * Automations (SPEC §14.2): rules that run an ordered sequence of steps when
 * something happens to an order — messages, waits, a webhook, a tag, a status
 * change, a note to the team. Ready-made templates switch on with one click;
 * every step of every run is in the log below.
 */

const STRINGS = {
  en: {
    title: "Automations",
    description: "Steps that run by themselves when something happens to an order: messages, waits, tags, status changes.",
    newRule: "New automation",
    notConnected: "WhatsApp isn't connected, so WhatsApp steps will fail until it is.",
    connect: "Connect WhatsApp",
    templatesTitle: "Ready-made automations",
    templatesDesc: "Switch one on and it joins your automations, where you can adjust it.",
    enable: "Switch on",
    planLocked: "Not in your current plan",
    seePlans: "See the plans",
    viewMessages: "Messages to approve",
    messagesTitle: "WhatsApp templates for “{name}”",
    messagesDesc:
      "WhatsApp only sends templates approved in your own Meta account. Create each of these there under exactly this name; until Meta approves it, that step fails and says so in the log.",
    templateName: "Template name",
    buttons: "Quick-reply buttons",
    close: "Close",
    templateEnabled: "“{name}” is on.",
    templateCoupon: "Coupon code (optional)",
    templateCouponHint: "The last reminder offers it to the customer.",
    rulesTitle: "Your automations",
    noRules: "No automations yet",
    noRulesDesc: "Pick what sets it off, then the steps it takes.",
    active: "Active",
    stats: "{sent} done · {skipped} skipped · {failed} failed",
    lastRun: "Last run {date}",
    never: "Never ran",
    edit: "Edit",
    delete: "Delete",
    saved: "Automation saved.",
    created: "Automation created.",
    deleteTitle: "Delete this automation?",
    deleteDesc: "“{name}” will stop running. Sequences that are waiting stop too. Its past runs stay in the log.",
    deleting: "Deleting…",
    cancel: "Cancel",
    deleted: "Automation deleted.",
    runsTitle: "Run log",
    filter: "Filter runs by result",
    allRules: "All automations",
    all: "All",
    sent: "Done",
    skipped: "Skipped",
    failed: "Failed",
    noRuns: "Nothing has run yet",
    runsDesc: "Each step an automation ran, skipped or failed on.",
    colTime: "Time",
    colRule: "Automation",
    colStep: "Step",
    colOrder: "Order",
    colStatus: "Result",
    colDetail: "Detail",
    deletedRule: "Deleted automation",
    wholeRule: "Whole automation",
  },
  ar: {
    title: "الأتمتة",
    description: "خطوات تعمل تلقائيًا عندما يحدث شيء للطلب: رسائل، انتظار، وسوم، تغيير حالة.",
    newRule: "أتمتة جديدة",
    notConnected: "واتساب غير مربوط، لذلك ستفشل خطوات واتساب حتى يتم ربطه.",
    connect: "ربط واتساب",
    templatesTitle: "أتمتة جاهزة",
    templatesDesc: "فعّل أيًّا منها فتنضم إلى أتمتتك، وتعدّلها من هناك.",
    enable: "تفعيل",
    planLocked: "غير متاحة في خطتك الحالية",
    seePlans: "عرض الخطط",
    viewMessages: "الرسائل المطلوب اعتمادها",
    messagesTitle: "قوالب واتساب لـ «{name}»",
    messagesDesc:
      "واتساب يرسل فقط القوالب المعتمدة في حسابك على Meta. أنشئ كل قالب هناك بنفس الاسم تمامًا؛ وحتى تعتمده Meta ستفشل هذه الخطوة ويظهر السبب في السجل.",
    templateName: "اسم القالب",
    buttons: "أزرار الرد السريع",
    close: "إغلاق",
    templateEnabled: "تم تفعيل «{name}».",
    templateCoupon: "كود خصم (اختياري)",
    templateCouponHint: "يظهر للعميل في التذكير الأخير.",
    rulesTitle: "الأتمتة الخاصة بك",
    noRules: "لا توجد أتمتة بعد",
    noRulesDesc: "اختر ما يبدأها، ثم الخطوات التي تنفّذها.",
    active: "مفعّلة",
    stats: "{sent} تمت · {skipped} تخطّت · {failed} فشلت",
    lastRun: "آخر تشغيل {date}",
    never: "لم تعمل بعد",
    edit: "تعديل",
    delete: "حذف",
    saved: "تم حفظ الأتمتة.",
    created: "تم إنشاء الأتمتة.",
    deleteTitle: "حذف هذه الأتمتة؟",
    deleteDesc: "ستتوقف «{name}» عن العمل، وتتوقف السلاسل المنتظرة أيضًا. سجل تشغيلها السابق يبقى.",
    deleting: "جارٍ الحذف…",
    cancel: "إلغاء",
    deleted: "تم حذف الأتمتة.",
    runsTitle: "سجل التشغيل",
    filter: "تصفية السجل حسب النتيجة",
    allRules: "كل الأتمتة",
    all: "الكل",
    sent: "تمت",
    skipped: "تخطّت",
    failed: "فشلت",
    noRuns: "لم يعمل شيء بعد",
    runsDesc: "كل خطوة نفّذتها الأتمتة أو تخطّتها أو فشلت فيها.",
    colTime: "الوقت",
    colRule: "الأتمتة",
    colStep: "الخطوة",
    colOrder: "الطلب",
    colStatus: "النتيجة",
    colDetail: "التفاصيل",
    deletedRule: "أتمتة محذوفة",
    wholeRule: "الأتمتة كلها",
  },
} satisfies Messages;

const RUN_TONE = { sent: "success", skipped: "neutral", failed: "danger" } as const;
const RUNS_PAGE = 50;
type RunFilter = "all" | AutomationFlowRunStatus;

export function AutomationsPage() {
  const t = useT(STRINGS);
  const at = useT(AUTOMATION_STRINGS);
  const { locale } = useLocale();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();

  const integration = useAsync(() => apiClient.getWhatsappIntegration(workspaceId), [workspaceId]);
  const rules = useAsync(() => automationFlowsList(apiClient, workspaceId), [workspaceId]);
  const templates = useAsync(() => automationFlowsListTemplates(apiClient, workspaceId), [workspaceId]);

  const [editing, setEditing] = useState<AutomationFlowRule | "new" | null>(null);
  const [toDelete, setToDelete] = useState<AutomationFlowRule | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [enabling, setEnabling] = useState<string | null>(null);
  const [messagesOf, setMessagesOf] = useState<AutomationFlowTemplate | null>(null);

  // --- run log (own paging + filters) ---
  const [runFilter, setRunFilter] = useState<RunFilter>("all");
  const [runRule, setRunRule] = useState("");
  const [runs, setRuns] = useState<AutomationFlowRun[]>([]);
  const [runsCursor, setRunsCursor] = useState<string | null>(null);
  const [runsLoading, setRunsLoading] = useState(true);
  const [runsMore, setRunsMore] = useState(false);
  const [runsError, setRunsError] = useState<unknown>(null);
  const runsCall = useRef(0);

  const loadRuns = useCallback(
    async (before: string | null, silent = false) => {
      const id = ++runsCall.current;
      if (before) setRunsMore(true);
      else if (!silent) setRunsLoading(true);
      setRunsError(null);
      try {
        const page = await automationFlowsListRuns(apiClient, workspaceId, {
          limit: RUNS_PAGE,
          before,
          status: runFilter === "all" ? undefined : runFilter,
          ruleId: runRule || undefined,
        });
        if (id !== runsCall.current) return;
        setRuns((prev) => (before ? [...prev, ...page.runs] : page.runs));
        setRunsCursor(page.nextCursor);
      } catch (err) {
        if (id === runsCall.current) setRunsError(err);
      } finally {
        if (id === runsCall.current) {
          setRunsLoading(false);
          setRunsMore(false);
        }
      }
    },
    [workspaceId, runFilter, runRule]
  );

  useEffect(() => {
    void loadRuns(null);
  }, [loadRuns]);

  const list = rules.data?.rules ?? [];
  const ruleNames = new Map(list.map((r) => [r.id, r.name]));

  async function toggle(rule: AutomationFlowRule, next: boolean) {
    setToggling(rule.id);
    try {
      await automationFlowsUpdate(apiClient, workspaceId, rule.id, { isActive: next });
      await rules.refresh({ silent: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setToggling(null);
    }
  }

  // A template whose last message can offer a coupon (abandoned cart) asks for the code first.
  const [couponFor, setCouponFor] = useState<AutomationFlowTemplate | null>(null);
  const [coupon, setCoupon] = useState("");

  function switchOn(template: AutomationFlowTemplate) {
    if (!template.acceptsCoupon) return void enableTemplate(template);
    setCoupon("");
    setCouponFor(template);
  }

  async function enableTemplate(template: AutomationFlowTemplate, couponCode = "") {
    setEnabling(template.key);
    try {
      await automationFlowsEnableTemplate(apiClient, workspaceId, template.key, locale === "en" ? "en" : "ar", couponCode ? { couponCode } : {});
      setCouponFor(null);
      toast.success(fmt(t.templateEnabled, { name: textIn(template.name, locale) }));
      await Promise.all([rules.refresh({ silent: true }), templates.refresh({ silent: true })]);
      if (template.whatsappTemplates.length > 0) setMessagesOf(template);
    } catch (err) {
      // The message names the feature the plan lacks; the card then shows itself locked.
      toast.error(errorMessage(err));
      if (err instanceof ApiError && err.code === "PLAN_FEATURE_REQUIRED") void templates.refresh({ silent: true });
    } finally {
      setEnabling(null);
    }
  }

  const lang = locale === "en" ? "en" : "ar";
  const allTemplates = templates.data ?? [];
  // One already switched on is an automation of the store, listed with the others.
  const ready = allTemplates.filter((template) => !template.ruleId);
  const templateOf = (rule: AutomationFlowRule) => allTemplates.find((template) => template.ruleId === rule.id);

  return (
    <div className="min-w-0 max-w-6xl">
      <PageHeader
        title={t.title}
        description={t.description}
        actions={
          <Button onClick={() => setEditing("new")} disabled={!rules.data}>
            <IconPlus className="size-4" />
            {t.newRule}
          </Button>
        }
      />

      {integration.data && !integration.data.connected && (
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[var(--radius-card)] border border-accent/40 bg-accent-soft px-4 py-3">
          <IconWhatsApp className="size-5 shrink-0 text-accent-dark" aria-hidden />
          <p className="min-w-0 flex-1 basis-60 text-sm text-ink">{t.notConnected}</p>
          <Link
            to={SETUP_AT.whatsapp}
            className="inline-flex min-h-9 items-center rounded-[var(--radius)] border border-accent/50 bg-paper-raised px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:min-h-11"
          >
            {t.connect}
          </Link>
        </div>
      )}

      <div className="space-y-4">
        <DataState loading={rules.loading && !rules.data} error={rules.error} onRetry={() => rules.refresh()} skeleton={<ListSkeleton rows={3} />}>
          {list.length > 0 ? (
            <Section title={t.rulesTitle} icon={IconLightning} tone="amber" flush>
              <ul className="divide-y divide-line">
                {list.map((rule) => {
                  const messages = templateOf(rule);
                  return (
                    <li key={rule.id} className="flex items-start gap-3 p-4 md:px-5 md:py-5">
                      <TriggerTile trigger={rule.trigger} muted={!rule.isActive} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3 max-sm:flex-wrap">
                          <div className="min-w-0 max-sm:basis-full">
                            <h3 className="truncate text-sm font-semibold text-ink" dir="auto">
                              {rule.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-ink-soft tabular-nums">
                              {rule.stats.lastRunAt
                                ? `${fmt(t.stats, { sent: rule.stats.sent, skipped: rule.stats.skipped, failed: rule.stats.failed })} · ${fmt(t.lastRun, { date: formatDateTime(rule.stats.lastRunAt) })}`
                                : t.never}
                            </p>
                          </div>
                          <div className="-my-1 flex shrink-0 items-center gap-1">
                            {messages && messages.whatsappTemplates.length > 0 && (
                              <IconButton icon={IconMessage} label={t.viewMessages} onClick={() => setMessagesOf(messages)} />
                            )}
                            <IconButton icon={IconEdit} label={t.edit} onClick={() => setEditing(rule)} />
                            <IconButton icon={IconDelete} label={`${t.delete} ${rule.name}`} title={t.delete} onClick={() => setToDelete(rule)} />
                            <Switch
                              checked={rule.isActive}
                              label={`${t.active}: ${rule.name}`}
                              busy={toggling === rule.id}
                              onChange={(next) => void toggle(rule, next)}
                              className="ms-1"
                            />
                          </div>
                        </div>
                        <div className="mt-2.5">
                          <AutomationFlow trigger={rule.trigger} steps={rule.actions} detailed />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Section>
          ) : (
            // The ready-made ones below are the way in; only without them does the page need saying so.
            templates.data &&
            ready.length === 0 && (
              <EmptyState
                icon={<IconRobot aria-hidden />}
                title={t.noRules}
                description={t.noRulesDesc}
                action={
                  <Button onClick={() => setEditing("new")}>
                    <IconPlus className="size-4" aria-hidden />
                    {t.newRule}
                  </Button>
                }
              />
            )
          )}
        </DataState>

        <DataState
          loading={templates.loading && !templates.data}
          error={templates.error}
          onRetry={() => templates.refresh()}
          skeleton={<ListSkeleton rows={6} />}
        >
          {ready.length > 0 && (
            <Section title={t.templatesTitle} icon={IconLayers} tone="violet" description={t.templatesDesc} flush>
              <ul className="divide-y divide-line">
                {ready.map((template) => (
                  <li key={template.key} className="flex flex-wrap items-start gap-x-3 gap-y-3 p-4 sm:flex-nowrap md:px-5 md:py-5">
                    <TriggerTile trigger={template.trigger} />
                    {/* On a phone the words take the whole row and the button goes under them. */}
                    <div className="min-w-0 flex-1 basis-[calc(100%-3.25rem)] sm:basis-0">
                      <h3 className="text-sm font-semibold text-ink">{textIn(template.name, lang)}</h3>
                      <p className="mt-0.5 max-w-3xl text-[13px] leading-5 text-ink-soft">{textIn(template.description, lang)}</p>
                      <div className="mt-2.5">
                        <AutomationFlow trigger={template.trigger} steps={template.steps} />
                      </div>
                    </div>
                    <div className="ms-13 flex shrink-0 items-center gap-1.5 sm:ms-0">
                      {template.whatsappTemplates.length > 0 && (
                        <IconButton icon={IconMessage} label={t.viewMessages} onClick={() => setMessagesOf(template)} />
                      )}
                      {template.planLocked ? (
                        // The plan gate (WHATSAPP_REQUIRE_PLAN_FEATURE): switching it on would be refused.
                        <span className="inline-flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
                          <span>{t.planLocked}</span>
                          <Link to="/subscription" className="font-medium text-primary hover:underline">
                            {t.seePlans}
                          </Link>
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="pointer-coarse:min-h-11"
                          aria-label={`${t.enable}: ${textIn(template.name, lang)}`}
                          disabled={enabling === template.key}
                          onClick={() => switchOn(template)}
                        >
                          {t.enable}
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </DataState>

      {/* The log of runs: nothing to say while no automation exists and none ever ran. */}
      {!(list.length === 0 && rules.data && !runsLoading && runs.length === 0 && runFilter === "all" && !runRule) && (
      <Section
        title={t.runsTitle} icon={IconHistory} tone="blue"
        description={t.runsDesc}
        flush
        actions={
          <Select aria-label={t.colRule} value={runRule} onChange={(e) => setRunRule(e.target.value)} className="h-9 max-w-52">
            <option value="">{t.allRules}</option>
            {list.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
        }
      >
        <div className="px-4 pb-3">
          <FilterTabs
            label={t.filter}
            value={runFilter}
            onChange={setRunFilter}
            tabs={[
              { value: "all", label: t.all },
              { value: "sent", label: t.sent },
              { value: "skipped", label: t.skipped },
              { value: "failed", label: t.failed },
            ]}
          />
        </div>
        <DataState skeleton={<ListSkeleton rows={4} />} loading={runsLoading} error={runsError} onRetry={() => void loadRuns(null)}>
          {runs.length === 0 ? (
            <div className="px-4 pb-4">
              <EmptyState icon={<IconChecklist aria-hidden />} title={t.noRuns} />
            </div>
          ) : (
            <DataTable
              rows={runs}
              rowKey={(run) => run.id}
              minWidth="50rem"
              columns={[
                { key: "time", header: t.colTime, cell: (run) => <span className="text-ink-soft">{formatDateTime(run.createdAt)}</span> },
                {
                  key: "rule",
                  header: t.colRule,
                  cell: (run) => (
                    <span className="text-ink" dir="auto">
                      {(run.ruleId && ruleNames.get(run.ruleId)) ?? t.deletedRule}
                    </span>
                  ),
                },
                {
                  key: "step",
                  header: t.colStep,
                  cell: (run) => (
                    <span className="text-ink-soft">
                      {run.stepType ? `${run.stepIndex !== null ? `${run.stepIndex + 1}. ` : ""}${stepTypeLabel(at, run.stepType)}` : t.wholeRule}
                    </span>
                  ),
                },
                {
                  key: "order",
                  header: t.colOrder,
                  cell: (run) =>
                    run.order ? (
                      <Link to={`/orders/${run.order.id}`} className="font-medium text-primary underline-offset-2 hover:underline">
                        <bdi dir="ltr">{run.order.orderNumber ?? "—"}</bdi>
                      </Link>
                    ) : (
                      "—"
                    ),
                },
                {
                  key: "status",
                  header: t.colStatus,
                  cell: (run) => <StatusBadge value={run.status} tone={RUN_TONE[run.status]} text={t[run.status]} />,
                },
                {
                  key: "detail",
                  header: t.colDetail,
                  cell: (run) => (
                    <span className={cn(run.status === "failed" ? "text-danger" : "text-ink-soft")} dir="auto">
                      {run.detail ?? "—"}
                    </span>
                  ),
                },
              ]}
            />
          )}
          <div className="pb-4">
            <LoadMore hasMore={Boolean(runsCursor)} loading={runsMore} onClick={() => void loadRuns(runsCursor)} />
          </div>
        </DataState>
      </Section>
      )}
      </div>

      {editing && rules.data && (
        <RuleEditorDialog
          key={editing === "new" ? "new" : editing.id}
          rule={editing === "new" ? null : editing}
          triggers={rules.data.triggers}
          tokens={rules.data.tokens}
          stepTypes={rules.data.stepTypes}
          onClose={() => setEditing(null)}
          onSaved={(_, created) => {
            setEditing(null);
            toast.success(created ? t.created : t.saved);
            void rules.refresh({ silent: true });
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t.deleteTitle}
        description={toDelete ? fmt(t.deleteDesc, { name: toDelete.name }) : undefined}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        busyLabel={t.deleting}
        destructive
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          await automationFlowsDelete(apiClient, workspaceId, toDelete.id);
          setToDelete(null);
          toast.success(t.deleted);
          await Promise.all([rules.refresh({ silent: true }), templates.refresh({ silent: true })]);
          void loadRuns(null, true);
        }}
      />

      <Modal
        open={Boolean(couponFor)}
        onClose={() => setCouponFor(null)}
        title={textIn(couponFor?.name, lang) ?? ""}
        footer={
          <>
            <Button variant="outline" onClick={() => setCouponFor(null)}>
              {t.cancel}
            </Button>
            <Button disabled={enabling !== null} onClick={() => couponFor && void enableTemplate(couponFor, coupon.trim())}>
              {t.enable}
            </Button>
          </>
        }
      >
        <TextField label={t.templateCoupon} hint={t.templateCouponHint} dir="ltr" maxLength={100} value={coupon} onChange={(e) => setCoupon(e.target.value)} />
      </Modal>

      <Modal
        open={Boolean(messagesOf)}
        onClose={() => setMessagesOf(null)}
        title={messagesOf ? fmt(t.messagesTitle, { name: textIn(messagesOf.name, lang) }) : ""}
        description={t.messagesDesc}
        footer={<Button onClick={() => setMessagesOf(null)}>{t.close}</Button>}
      >
        <div className="space-y-4">
          {(messagesOf?.whatsappTemplates ?? []).map((m) => (
            <div key={m.name} className="rounded-[var(--radius)] border border-line p-3">
              <p className="text-xs text-ink-soft">{t.templateName}</p>
              <code dir="ltr" className="block select-all font-mono text-sm text-ink text-start">
                {m.name}
              </code>
              <p dir="rtl" className="mt-2 select-all whitespace-pre-wrap rounded bg-paper p-2 text-sm text-ink">
                {m.body}
              </p>
              {m.buttons && m.buttons.length > 0 && (
                <p className="mt-2 text-xs text-ink-soft">
                  {t.buttons}:{" "}
                  {m.buttons.map((b) => (
                    <span key={b} dir="rtl" className="me-1 inline-block rounded-full border border-line px-2 py-0.5 text-ink">
                      {b}
                    </span>
                  ))}
                </p>
              )}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
