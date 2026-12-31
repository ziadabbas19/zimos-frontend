import { useT, fmt, type Messages } from "@/i18n/LocaleContext";
import { REFERRAL_STRINGS } from "@/lib/referralStrings";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger, buttonVariants } from "@store-builder/ui";
import { PageHeader } from "@/components/PageHeader";
import { DataState, EmptyBlock } from "@/components/DataState";
import { DetailRow } from "@/components/Drawer";
import { Mono, Panel } from "@/components/Panel";
import { PricingBadge, Status, StatusBadge } from "@/components/StatusBadge";
import { StoreLinks } from "@/components/StoreLink";
import { WorkspaceStatus } from "@/components/workspace";
import { BusinessTypeRow } from "@/components/businessType";
import { SubscriptionCharges } from "@/components/charges";
import { StoreAccessPanel } from "@/components/storeAccess";
import { FeatureOverridesPanel, ManualSubscriptionPanel, StoreAuditPanel } from "@/components/storeBilling";
import { StoreWalletPanel } from "@/components/storeWallet";
import { WorkspaceReferralsPanel } from "@/components/storeReferrals";
import { useAuth } from "@/context/AuthContext";
import { P } from "@/lib/permissions";
import { useAsync } from "@/lib/useAsync";
import * as adminApi from "@/lib/adminApi";
import { formatDate, formatMinorMoney, formatNumber, formatRelative } from "@/lib/format";

const STRINGS = {
  en: {
    overview: "Overview",
    subscription: "Subscription",
    workspaces: "Workspaces",
    workspace: "Workspace",
    notFound: "Workspace not found",
    notInList: "No workspace with id “{id}” is in the current workspace list.",
    back: "Back to workspaces",
    name: "Name",
    address: "Address",
    links: "Links",
    workspaceId: "Workspace ID",
    status: "Status",
    currency: "Currency",
    created: "Created",
    activity: "Activity",
    ordersPlaced: "Orders placed",
    lifetime: "A lifetime count. Revenue, a 30-day window and delivery rates need workspace metrics on",
    lifetimeEnd: ", which returns only this total.",
    missing:
      "Team members, the full domain list with its DNS records, locale and theme settings, and the activity trail each need an admin endpoint that doesn't exist yet, so they aren't shown here.",
    never: "This workspace has never had a subscription.",
    plan: "Plan",
    planCode: "Plan code",
    billingCycle: "Billing cycle",
    monthly: "Monthly",
    yearly: "Yearly",
    mrr: "MRR",
    provider: "Provider",
    billingPeriod: "Billing period",
    trialEnds: "Trial ends",
    period: "Period",
    notStarted: "Not started, the store is a draft",
    periodStart: "Period start",
    periodEnd: "Period end",
    grace: "Grace until",
    cancels: "Cancels at period end",
    yes: "Yes",
    no: "No",
    chargesNote:
      "Charges are created here, or when the merchant pays online (Fawaterak, while online payment is switched on); a payment that arrived another way is recorded here by hand. Activating, changing the plan, extending or ending the subscription by hand never creates a charge or an agent commission.",
  },
  ar: {
    overview: "نظرة عامة",
    subscription: "الاشتراك",
    workspaces: "المتاجر",
    workspace: "المتجر",
    notFound: "المتجر غير موجود",
    notInList: "لا يوجد متجر بالمعرّف \"{id}\" في قائمة المتاجر الحالية.",
    back: "العودة إلى المتاجر",
    name: "الاسم",
    address: "العنوان",
    links: "الروابط",
    workspaceId: "معرّف المتجر",
    status: "الحالة",
    currency: "العملة",
    created: "تاريخ الإنشاء",
    activity: "النشاط",
    ordersPlaced: "الطلبات المسجّلة",
    lifetime: "عدد إجمالي منذ البداية. الإيرادات ونافذة الثلاثين يومًا ونسب التسليم تحتاج إلى مقاييس المتاجر في",
    lifetimeEnd: "، التي لا تُرجع إلا هذا الإجمالي.",
    missing:
      "أعضاء الفريق وقائمة النطاقات الكاملة بسجلات DNS وإعدادات اللغة والثيم وسجل النشاط تحتاج كلها إلى نقاط وصول إدارية لم تُنشأ بعد، لذلك لا تظهر هنا.",
    never: "لم يكن لهذا المتجر اشتراك من قبل.",
    plan: "الخطة",
    planCode: "رمز الخطة",
    billingCycle: "دورة الفوترة",
    monthly: "شهرية",
    yearly: "سنوية",
    mrr: "الإيراد الشهري المتكرر",
    provider: "مزوّد الدفع",
    billingPeriod: "فترة الفوترة",
    trialEnds: "تنتهي التجربة",
    period: "الفترة",
    notStarted: "لم تبدأ، المتجر مسودة",
    periodStart: "بداية الفترة",
    periodEnd: "نهاية الفترة",
    grace: "مهلة السماح حتى",
    cancels: "يُلغى في نهاية الفترة",
    yes: "نعم",
    no: "لا",
    chargesNote:
      "تُنشأ المطالبات من هنا، أو عندما يدفع التاجر إلكترونيًا (فواتيرك، ما دام الدفع الإلكتروني مفعّلًا)؛ والدفعة التي تصل بطريقة أخرى تُسجَّل هنا يدويًا. تفعيل الاشتراك أو تغيير الخطة أو التمديد أو الإنهاء يدويًا لا ينشئ مطالبة ولا عمولة وكيل.",
  },
} satisfies Messages;

const TABS = [
  { key: "overview" },
  { key: "subscription" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function isTab(v: string | null): v is TabKey {
  return TABS.some((t) => t.key === v);
}

export function WorkspaceDetailPage() {
  const tx = useT(STRINGS);
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const { can } = useAuth();
  const tReferrals = useT(REFERRAL_STRINGS);
  const canReadSubscription = can(P.SUBSCRIPTIONS_VIEW);
  // The second tab holds the subscription, the store's audit trail and its
  // agent: gone for an account that can read none of them.
  const tabs = TABS.filter((t) => t.key !== "subscription" || canReadSubscription || can(P.AUDIT_LOG_VIEW) || can(P.AGENTS_VIEW));
  const tabParam = params.get("tab");
  const tab: TabKey = isTab(tabParam) && tabs.some((t) => t.key === tabParam) ? tabParam : "overview";
  const { data, loading, error, refresh } = useAsync(() => adminApi.getWorkspaceRow(id, can), [id]);
  // Bumped by a change in one card, so the others that read the same records
  // (subscription, charges, features, balance, audit log) load them again.
  const [planVersion, setPlanVersion] = useState(0);
  const [chargeVersion, setChargeVersion] = useState(0);
  const [featureVersion, setFeatureVersion] = useState(0);
  const [walletVersion, setWalletVersion] = useState(0);

  // A refresh behind the page that fails keeps what is on it.
  if (loading || (error && !data)) {
    return (
      <div>
        <PageHeader title={tx.workspace} back={{ to: "/workspaces", label: tx.workspaces }} />
        <DataState loading={loading} error={error} onRetry={() => void refresh()}>
          {null}
        </DataState>
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <PageHeader title={tx.notFound} back={{ to: "/workspaces", label: tx.workspaces }} />
        <EmptyBlock
          message={fmt(tx.notInList, { id })}
          action={
            <Link to="/workspaces" className={buttonVariants({ variant: "outline", size: "sm" })}>
              {tx.back}
            </Link>
          }
        />
      </div>
    );
  }

  const { workspace: ws, subscription: sub } = data;

  return (
    <div>
      <PageHeader
        title={ws.name}
        titleBadge={<WorkspaceStatus row={data} />}
        description={ws.slug}
        back={{ to: "/workspaces", label: tx.workspaces }}
      />

      <Tabs value={tab} onValueChange={(v) => setParams({ tab: String(v) }, { replace: true })}>
        {tabs.length > 1 && (
          <div className="overflow-x-auto border-b border-line">
            <TabsList variant="line" className="h-10">
              {tabs.map((t) => (
                <TabsTrigger key={t.key} value={t.key}>
                  {tx[t.key]}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        )}

        <TabsContent value="overview" className="pt-5">
          <div className="mb-4">
            <StoreAccessPanel workspaceId={ws.id} onChanged={() => void refresh({ silent: true })} />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel title={tx.workspace}>
              <dl>
                <DetailRow label={tx.name}>{ws.name}</DetailRow>
                <DetailRow label={tx.address}>
                  <Mono>{ws.slug}</Mono>
                </DetailRow>
                <DetailRow label={tx.links}>
                  <StoreLinks workspace={ws} />
                </DetailRow>
                <DetailRow label={tx.workspaceId}>
                  <Mono>{ws.id}</Mono>
                </DetailRow>
                <DetailRow label={tx.status}>
                  <Status value={ws.status} />
                </DetailRow>
                <DetailRow label={tx.currency}>{ws.defaultCurrency}</DetailRow>
                <BusinessTypeRow workspace={ws} />
                <DetailRow label={tx.created}>
                  {formatDate(ws.createdAt)}
                  <span className="ms-2 text-xs text-ink-soft">{formatRelative(ws.createdAt)}</span>
                </DetailRow>
              </dl>
            </Panel>

            <Panel title={tx.activity}>
              <dl>
                <DetailRow label={tx.ordersPlaced}>
                  <span className="tabular">{formatNumber(ws.orderCount)}</span>
                </DetailRow>
              </dl>
              <p className="mt-3 text-xs text-ink-soft">
                {tx.lifetime} <code className="font-mono">GET /admin/workspaces</code>
                {tx.lifetimeEnd}
              </p>
            </Panel>
          </div>

          <p className="mt-4 text-xs text-ink-soft">
            {tx.missing}
          </p>
        </TabsContent>

        <TabsContent value="subscription" className="pt-5">
          {sub && canReadSubscription && (
            <div className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
              <ManualSubscriptionPanel
                key={`charge-${chargeVersion}`}
                workspaceId={ws.id}
                canManage={can(P.SUBSCRIPTIONS_MANAGE)}
                onChanged={() => {
                  setPlanVersion((v) => v + 1);
                  void refresh({ silent: true });
                }}
              />
              <FeatureOverridesPanel
                key={`${planVersion}-${chargeVersion}`}
                workspaceId={ws.id}
                canManage={can(P.SUBSCRIPTIONS_MANAGE)}
                onChanged={() => setFeatureVersion((v) => v + 1)}
              />
            </div>
          )}
          {!canReadSubscription ? null : !sub ? (
            <EmptyBlock message={tx.never} />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Panel title={tx.plan}>
                <dl>
                  <DetailRow label={tx.plan}>{sub.planName ?? "—"}</DetailRow>
                  <DetailRow label={tx.planCode}>
                    {sub.planCode ? <Mono>{sub.planCode}</Mono> : "—"}
                  </DetailRow>
                  <DetailRow label={tx.billingCycle}>
                    {sub.billingCycle === "yearly" ? tx.yearly : tx.monthly}
                  </DetailRow>
                  <DetailRow label={tx.mrr}>
                    <span className="tabular">{formatMinorMoney(sub.mrr, sub.currency)}</span>
                    <PricingBadge kind={sub.pricingKind} />
                  </DetailRow>
                  <DetailRow label={tx.provider}>{sub.externalProvider ?? "—"}</DetailRow>
                </dl>
              </Panel>

              <Panel title={tx.billingPeriod}>
                <dl>
                  <DetailRow label={tx.status}>
                    <Status value={sub.status} />
                  </DetailRow>
                  <DetailRow label={tx.trialEnds}>
                    {sub.trialEndsAt ? (
                      <>
                        {formatDate(sub.trialEndsAt)}
                        <span className="ms-2 text-xs text-ink-soft">
                          {formatRelative(sub.trialEndsAt)}
                        </span>
                      </>
                    ) : (
                      "—"
                    )}
                  </DetailRow>
                  {ws.draft ? (
                    // A draft's stored period is a placeholder (the trial it would
                    // have had without REQUIRE_SUBSCRIPTION_TO_GO_LIVE); nothing runs yet.
                    <DetailRow label={tx.period}>
                      <span className="text-ink-soft">{tx.notStarted}</span>
                    </DetailRow>
                  ) : (
                    <>
                      <DetailRow label={tx.periodStart}>{formatDate(sub.currentPeriodStart)}</DetailRow>
                      <DetailRow label={tx.periodEnd}>{formatDate(sub.currentPeriodEnd)}</DetailRow>
                    </>
                  )}
                  <DetailRow label={tx.grace}>{formatDate(sub.graceUntil)}</DetailRow>
                  <DetailRow label={tx.cancels}>
                    {sub.cancelAtPeriodEnd ? (
                      <StatusBadge tone="warning">{tx.yes}</StatusBadge>
                    ) : (
                      <StatusBadge tone="neutral">{tx.no}</StatusBadge>
                    )}
                  </DetailRow>
                </dl>
              </Panel>
            </div>
          )}

          {sub && canReadSubscription && (
            <SubscriptionCharges
              key={planVersion}
              workspaceId={ws.id}
              onChanged={() => {
                setChargeVersion((v) => v + 1);
                void refresh({ silent: true });
              }}
            />
          )}

          {canReadSubscription && (
            <StoreWalletPanel key={`${planVersion}-${chargeVersion}`} workspaceId={ws.id} onChanged={() => setWalletVersion((v) => v + 1)} />
          )}

          {can(P.AUDIT_LOG_VIEW) && (
            <div className="mt-4">
              <StoreAuditPanel key={`${planVersion}-${chargeVersion}-${featureVersion}-${walletVersion}`} workspaceId={ws.id} />
            </div>
          )}

          {canReadSubscription && (
            <p className="mt-4 text-xs text-ink-soft">
              {tx.chargesNote}
            </p>
          )}

          {can(P.AGENTS_VIEW) && (
            <div className="mt-8">
              <h2 className="mb-3 font-display text-lg font-medium text-ink">{tReferrals.storeSection}</h2>
              <WorkspaceReferralsPanel workspaceId={id} />
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
