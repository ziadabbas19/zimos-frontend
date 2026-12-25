import { useId, useMemo, useState, type FormEvent } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { IconArrowDown, IconArrowUp, IconExternal } from "@/components/icons";
import { Alert, Button, Input, Label, cn } from "@store-builder/ui";
import {
  ApiError,
  type PaymentGatewayInfo,
  type PaymentMethodEntry,
} from "@store-builder/api-client";
import { providerLogo } from "@/lib/providers";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/errorMessages";
import { useReportDirty } from "@/lib/useUnsavedGuard";
import { formatDateTime } from "@/lib/format";
import { STOREFRONT_URL } from "@/lib/storefrontUrl";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useCommon, useLocale, useT, textIn, type Messages } from "@/i18n/LocaleContext";
import { PageHeader } from "@/components/PageHeader";
import { SettingsLayout, SettingsPane, useSettingsSection, type SettingsSectionDef } from "@/components/settings";
import { DataState } from "@/components/DataState";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CopyButton } from "@/components/CopyButton";
import { ProviderLogo } from "@/components/ProviderLogo";
import { useToast } from "@/components/Toast";
import { AppsLink } from "@/components/AppsLink";
import { SETUP_AT } from "@/lib/appPages";
import { APPS_ENABLED } from "@/lib/features";
import { ManualMethodsSection } from "./ManualMethodsSection";
import { PAYMENT_ROLES, PAYMENT_SECTION_STRINGS, SHOWN_PAYMENT_SECTIONS } from "./paymentSections";

const STRINGS = {
  en: {
    ...PAYMENT_SECTION_STRINGS.en,
    title: "Payments",
    description: "Your own gateway for card and wallet payments. The money goes straight to your gateway account.",
    viewOnly: "Only the store owner or a workspace manager can manage payments.",
    viewOnlyForbidden: "Your role can't manage payments, so this is shown read-only.",
    notAvailableTitle: "Not available yet",
    notAvailable: "Online payments aren't switched on for this server yet. Your store keeps taking cash on delivery.",
    offlineNotice:
      "Online checkout isn't live on the platform yet: shoppers see cash on delivery only. You can connect and test your gateway now.",
    inApps: "Gateways and wallets",
    search: "Search the payment settings…",
    notConnected: "Not connected",
    connected: "Connected",
    invalid: "Keys rejected",
    invalidNote: "{name} rejected the saved keys. Enter them again to keep taking online payments.",
    modeTest: "Test mode",
    modeLive: "Live",
    testNote:
      "Test keys: card and wallet only show in your store preview, never to real shoppers, and orders paid in test mode can't be shipped.",
    previewButton: "Test checkout in store preview",
    previewOpening: "Opening preview…",
    connectedSince: "Connected {date}",
    lastWebhook: "Last payment update received {date}",
    noWebhookYet: "No payment update received yet. Check that the webhook URL below is pasted into each integration.",
    noWebhookYetAutomatic: "No payment update received yet. The first arrives with the first payment.",
    webhookTitle: "Webhook URL",
    webhookHint: "Paste this into \"{field}\" of each {name} integration you entered below.",
    webhookHintAutomatic:
      "Nothing to paste for payments: {name} is given this URL with every payment. To also see refunds you make in {name}'s own dashboard, add it there under \"{field}\" (events: refund, partial_refund, void).",
    webhookHintNothingToPaste: "Nothing to paste: {name} is given this URL with every payment.",
    refundsInDashboard: "Refunds of {name} payments are made in your {name} dashboard, not from here.",
    notice_customer_pays_fees:
      "Your {name} account adds its fees to what the shopper pays. When the amount paid differs from the order total, the order is flagged for you to check. To avoid it, set {name} to charge the fees to you.",
    copyWebhook: "Copy webhook URL",
    setupTitle: "How to connect {name}",
    helpLinks: "Help",
    connect: "Connect {name}",
    connectWord: "Connect",
    credentialsTitle: "Keys",
    credentialsHint: "Stored encrypted and never shown again.",
    methodsTitle: "Payment methods",
    methodsHint: "Enter the integration ID for each method you want to offer.",
    keyMissing: "Fill this in.",
    idNumbersOnly: "Numbers only.",
    idMissing: "Add at least one integration ID.",
    submitConnect: "Check keys and connect",
    checking: "Checking with {name}…",
    replaceKeys: "Replace keys",
    editIds: "Edit integration IDs",
    accountMethods: "Methods on your {name} account",
    recheck: "Check the account again",
    rechecking: "Checking…",
    recheckedToast: "{name} account checked.",
    methodNames: "card|mobile wallet",
    saveIds: "Save",
    disconnect: "Disconnect",
    disconnectTitle: "Disconnect {name}?",
    disconnectDescription: "Shoppers will no longer be able to pay with {name}. Past payments and refunds stay on their orders.",
    connectedToast: "{name} is connected.",
    savedToast: "{name} settings saved.",
    disconnectedToast: "{name} disconnected.",
    methodCod: "Cash on delivery",
    methodCard: "{name}: card",
    methodWallet: "{name}: mobile wallet",
    methodUnavailable: "Not connected",
    moveUp: "Move up",
    moveDown: "Move down",
    saveMethods: "Save methods",
    methodsSaved: "Payment methods saved.",
    on: "On",
  },
  ar: {
    ...PAYMENT_SECTION_STRINGS.ar,
    title: "المدفوعات",
    description: "بوابة الدفع الخاصة بك للدفع بالبطاقة أو المحفظة. تصل الأموال مباشرة إلى حسابك لدى البوابة.",
    viewOnly: "مالك المتجر أو مدير مساحة العمل فقط يمكنه إدارة المدفوعات.",
    viewOnlyForbidden: "دورك لا يسمح بإدارة المدفوعات، لذلك تظهر للعرض فقط.",
    notAvailableTitle: "غير متاح بعد",
    notAvailable: "الدفع الإلكتروني غير مفعّل على هذا الخادم بعد. متجرك مستمر في الدفع عند الاستلام.",
    offlineNotice:
      "الدفع الإلكتروني لم يُفعَّل على المنصة بعد: يرى العملاء الدفع عند الاستلام فقط. يمكنك ربط البوابة وتجربتها من الآن.",
    inApps: "بوابات الدفع والمحافظ",
    search: "ابحث في إعدادات الدفع…",
    notConnected: "غير مربوطة",
    connected: "مربوطة",
    invalid: "المفاتيح مرفوضة",
    invalidNote: "رفضت {name} المفاتيح المحفوظة. أدخلها مرة أخرى لمواصلة الدفع الإلكتروني.",
    modeTest: "وضع التجربة",
    modeLive: "تشغيل فعلي",
    testNote:
      "مفاتيح تجربة: البطاقة والمحفظة تظهران في معاينة متجرك فقط وليس للعملاء الحقيقيين، والطلبات المدفوعة في وضع التجربة لا يمكن شحنها.",
    previewButton: "جرّب الدفع في معاينة المتجر",
    previewOpening: "جارٍ فتح المعاينة…",
    connectedSince: "مربوطة منذ {date}",
    lastWebhook: "آخر تحديث دفع وصل {date}",
    noWebhookYet: "لم يصل أي تحديث دفع بعد. تأكد أن رابط الإشعارات (webhook) بالأسفل ملصوق في كل تكامل.",
    noWebhookYetAutomatic: "لم يصل أي تحديث دفع بعد. أول تحديث يصل مع أول عملية دفع.",
    webhookTitle: "رابط الإشعارات (Webhook)",
    webhookHint: "الصق هذا الرابط في خانة \"{field}\" لكل تكامل من تكاملات {name} التي أدخلتها بالأسفل.",
    webhookHintAutomatic:
      "لا حاجة إلى لصق أي شيء للمدفوعات: يستلم {name} هذا الرابط مع كل عملية دفع. لتظهر هنا أيضًا الاستردادات التي تجريها من لوحة {name} نفسها، أضفه هناك في \"{field}\" (الأحداث: refund و partial_refund و void).",
    webhookHintNothingToPaste: "لا حاجة إلى لصق أي شيء: يستلم {name} هذا الرابط مع كل عملية دفع.",
    refundsInDashboard: "استرداد مدفوعات {name} يتم من لوحة تحكم {name}، وليس من هنا.",
    notice_customer_pays_fees:
      "حساب {name} يضيف رسومه على ما يدفعه العميل. إذا اختلف المبلغ المدفوع عن إجمالي الطلب، يُعلَّم الطلب لتراجعه. لتجنّب ذلك، اضبط {name} بحيث تتحمّل أنت الرسوم.",
    copyWebhook: "نسخ رابط الإشعارات (webhook)",
    setupTitle: "طريقة ربط {name}",
    helpLinks: "مساعدة",
    connect: "ربط {name}",
    connectWord: "ربط",
    credentialsTitle: "المفاتيح",
    credentialsHint: "تُحفظ مشفّرة ولا تظهر مرة أخرى.",
    methodsTitle: "طرق الدفع",
    methodsHint: "أدخل رقم التكامل لكل طريقة تريد تقديمها.",
    keyMissing: "املأ هذه الخانة.",
    idNumbersOnly: "أرقام فقط.",
    idMissing: "أضف رقم تكامل واحدًا على الأقل.",
    submitConnect: "تحقق من المفاتيح واربط",
    checking: "جارٍ التحقق مع {name}…",
    replaceKeys: "تغيير المفاتيح",
    editIds: "تعديل أرقام التكامل",
    accountMethods: "الطرق المتاحة في حساب {name}",
    recheck: "إعادة فحص الحساب",
    rechecking: "جارٍ الفحص…",
    recheckedToast: "تم فحص حساب {name}.",
    methodNames: "بطاقة|محفظة إلكترونية",
    saveIds: "حفظ",
    disconnect: "إلغاء الربط",
    disconnectTitle: "إلغاء ربط {name}؟",
    disconnectDescription: "لن يستطيع العملاء الدفع عبر {name}. المدفوعات والاستردادات السابقة تبقى على طلباتها.",
    connectedToast: "تم ربط {name}.",
    savedToast: "تم حفظ إعدادات {name}.",
    disconnectedToast: "تم إلغاء ربط {name}.",
    methodCod: "الدفع عند الاستلام",
    methodCard: "{name}: بطاقة",
    methodWallet: "{name}: محفظة إلكترونية",
    methodUnavailable: "غير مربوطة",
    moveUp: "تحريك لأعلى",
    moveDown: "تحريك لأسفل",
    saveMethods: "حفظ طرق الدفع",
    methodsSaved: "تم حفظ طرق الدفع.",
    on: "مفعّلة",
  },
} satisfies Messages;

/** /payments — gateway connections and the checkout method list. */
export function PaymentsPage() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const { currentWorkspace } = useWorkspace();
  const roleAllows = PAYMENT_ROLES.has(currentWorkspace?.role ?? "");
  const [forbidden, setForbidden] = useState(false);
  const canManage = roleAllows && !forbidden;

  const gateways = useAsync(
    () => (roleAllows ? apiClient.listPaymentGateways(workspaceId) : Promise.resolve(null)),
    [workspaceId, roleAllows]
  );
  const methods = useAsync(
    () => (roleAllows ? apiClient.listPaymentMethods(workspaceId) : Promise.resolve(null)),
    [workspaceId, roleAllows]
  );
  const list = gateways.data;

  function refreshAll() {
    void gateways.refresh({ silent: true });
    void methods.refresh({ silent: true });
  }

  const sections = useMemo<SettingsSectionDef[]>(
    () =>
      SHOWN_PAYMENT_SECTIONS.map((section) => ({
        id: section.id,
        label: t[section.label],
        description: t[section.hint],
        icon: section.icon,
        tone: section.tone,
        keywords: [...section.keywords],
      })),
    [t]
  );
  const { current, select } = useSettingsSection(sections);
  const [params] = useSearchParams();
  // What the pane holds: the section in the address, or the first.
  const shown = sections.find((section) => section.id === current) ?? sections[0];

  // A role with no payment access gets the one line it always got, in the same frame as the page.
  if (!roleAllows) {
    return (
      <div className="max-w-3xl space-y-8">
        <PageHeader title={t.title} description={t.description} />
        <Alert>{t.viewOnly}</Alert>
      </div>
    );
  }

  // An old link to InstaPay and the wallets, or to the gateways.
  const asked = params.get("tab");
  if (APPS_ENABLED && (asked === "manual" || asked === "gateways")) return <Navigate to={SETUP_AT.payments} replace />;

  const pane = (
      <SettingsPane title={shown.label} description={shown.description} icon={shown.icon} tone={shown.tone}>
        {/* The store's own InstaPay / wallet numbers: no gateway, and not behind the online-payments switch. */}
        {shown.id === "manual" && <ManualMethodsSection workspaceId={workspaceId} />}
        {shown.id !== "manual" && (
          <DataState loading={gateways.loading} error={gateways.error} onRetry={() => gateways.refresh()}>
            {list && !list.configured ? (
              <div className="rounded-[0.5rem] border border-dashed border-line px-4 py-5">
                <p className="text-sm font-medium text-ink">{t.notAvailableTitle}</p>
                <p className="mt-1 text-sm text-ink-soft">{t.notAvailable}</p>
              </div>
            ) : (
              <div className="space-y-8">
                {forbidden && <Alert>{t.viewOnlyForbidden}</Alert>}
                {list && !list.onlineEnabled && <Alert>{t.offlineNotice}</Alert>}
                {shown.id === "gateways" && (
                  <section className="space-y-4">
                    {list?.gateways.map((gateway) => (
                      <GatewayCard
                        key={gateway.code}
                        gateway={gateway}
                        canManage={canManage}
                        onForbidden={() => setForbidden(true)}
                        onChanged={refreshAll}
                      />
                    ))}
                  </section>
                )}
                {shown.id === "methods" && methods.data && list && (
                  <MethodList
                    key={JSON.stringify(methods.data.methods.map((m) => [m.id, m.enabled, m.available]))}
                    methods={methods.data.methods}
                    gateways={list.gateways}
                    canManage={canManage}
                    onForbidden={() => setForbidden(true)}
                    onSaved={(next) => methods.setData({ ...methods.data!, methods: next })}
                  />
                )}
              </div>
            )}
          </DataState>
        )}
      </SettingsPane>
  );
  // With the gateways in the app library one section is left: a page of its own, with no list beside it.
  if (APPS_ENABLED) {
    return (
      <div className="max-w-3xl space-y-4">
        <h1 className="sr-only">{t.title}</h1>
        {pane}
        <AppsLink to={SETUP_AT.payments} label={t.inApps} />
      </div>
    );
  }
  return (
    <SettingsLayout title={t.title} sections={sections} current={current} onSelect={select} searchPlaceholder={t.search} searchScope="payments">
      {pane}
    </SettingsLayout>
  );
}

type CardMode = "view" | "connect" | "ids";

/** One gateway's connection on its own: its page in the app library (pages/apps). */
export function GatewayConnection({ code, onChanged }: { code: string; onChanged?: () => void }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const { currentWorkspace } = useWorkspace();
  const roleAllows = PAYMENT_ROLES.has(currentWorkspace?.role ?? "");
  const [forbidden, setForbidden] = useState(false);
  const gateways = useAsync(
    () => (roleAllows ? apiClient.listPaymentGateways(workspaceId) : Promise.resolve(null)),
    [workspaceId, roleAllows]
  );
  const list = gateways.data;
  const gateway = list?.configured ? list.gateways.find((item) => item.code === code) : undefined;

  if (!roleAllows) return <Alert>{t.viewOnly}</Alert>;
  return (
    <DataState loading={gateways.loading} error={gateways.error} onRetry={() => gateways.refresh()}>
      <div className="space-y-4">
        {forbidden && <Alert>{t.viewOnlyForbidden}</Alert>}
        {list && !list.onlineEnabled && <Alert>{t.offlineNotice}</Alert>}
        {gateway ? (
          <GatewayCard
            alone
            gateway={gateway}
            canManage={!forbidden}
            onForbidden={() => setForbidden(true)}
            onChanged={() => {
              void gateways.refresh({ silent: true });
              onChanged?.();
            }}
          />
        ) : (
          <Alert>{t.notAvailable}</Alert>
        )}
      </div>
    </DataState>
  );
}

function GatewayCard({
  alone = false,
  gateway,
  canManage,
  onForbidden,
  onChanged,
}: {
  /** Under its own name and logo already (pages/apps): neither is said again, and its form is open until it is connected. */
  alone?: boolean;
  gateway: PaymentGatewayInfo;
  canManage: boolean;
  onForbidden: () => void;
  onChanged: () => void;
}) {
  const t = useT(STRINGS);
  const common = useCommon();
  const { locale } = useLocale();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const name = gateway.name;
  const connection = gateway.connection;
  // Kashier: the methods come from the account itself; only keys are typed in.
  const fromAccount = gateway.methodsFromAccount;
  const [cardName, walletName] = t.methodNames.split("|");

  const [chosen, setMode] = useState<CardMode>("view");
  const opensOnForm = alone && canManage && !connection;
  const mode: CardMode = opensOnForm && chosen === "view" ? "connect" : chosen;
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [ids, setIds] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [openingPreview, setOpeningPreview] = useState(false);

  // The integration IDs as saved, to start the form from each time it opens.
  function savedIds() {
    const settings = connection?.settings ?? {};
    return Object.fromEntries(
      gateway.settingFields.map((f) => [f.key, settings[f.key] != null ? String(settings[f.key]) : ""])
    );
  }

  function openForm(next: CardMode) {
    setTried(false);
    setError(null);
    setIds(savedIds());
    setMode(next);
  }

  function fail(err: unknown) {
    if (err instanceof ApiError && err.status === 403) {
      toast.error(errorMessage(err));
      onForbidden();
      setMode("view");
      return;
    }
    setError(errorMessage(err));
  }

  function settingsPayload() {
    return Object.fromEntries(
      gateway.settingFields.map((f) => [f.key, ids[f.key]?.trim() ? Number(ids[f.key].trim()) : null])
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (noId || Object.keys(problems).length > 0) return;
    setBusy(true);
    setError(null);
    const wasConnected = Boolean(connection);
    try {
      await apiClient.connectPaymentGateway(workspaceId, gateway.code, {
        ...(mode === "connect" ? { credentials } : {}),
        ...(fromAccount ? {} : { settings: settingsPayload() }),
      });
      setCredentials({});
      setMode("view");
      toast.success(fmt(mode === "connect" && !wasConnected ? t.connectedToast : t.savedToast, { name }));
      onChanged();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  /** Re-verifies the stored keys and re-reads the account's methods. */
  async function recheck() {
    setBusy(true);
    setError(null);
    try {
      await apiClient.connectPaymentGateway(workspaceId, gateway.code, {});
      toast.success(fmt(t.recheckedToast, { name }));
      onChanged();
    } catch (err) {
      fail(err);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function confirmDisconnect() {
    try {
      await apiClient.disconnectPaymentGateway(workspaceId, gateway.code);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setDisconnecting(false);
        fail(err);
        return;
      }
      throw new Error(errorMessage(err));
    }
    setDisconnecting(false);
    toast.success(fmt(t.disconnectedToast, { name }));
    onChanged();
  }

  async function openPreview() {
    setOpeningPreview(true);
    // Opened before the await so the browser treats it as a user action.
    const win = window.open("", "_blank");
    try {
      const { token } = await apiClient.createPaymentPreviewToken(workspaceId);
      const url = `${STOREFRONT_URL}/store/${workspaceId}?paymentsPreview=${encodeURIComponent(token)}`;
      if (win) win.location.href = url;
      else window.open(url, "_blank", "noopener");
    } catch (err) {
      win?.close();
      fail(err);
    } finally {
      setOpeningPreview(false);
    }
  }

  // What the form still needs, box by box; shown once it was sent.
  const idOf = (key: string) => (ids[key] ?? "").trim();
  const noId = !fromAccount && gateway.settingFields.length > 0 && gateway.settingFields.every((f) => !idOf(f.key));
  const problems: Record<string, string> = {
    ...(mode === "connect" ? Object.fromEntries(gateway.credentialFields.filter((f) => !(credentials[f.key] ?? "").trim()).map((f) => [f.key, t.keyMissing])) : {}),
    ...(fromAccount ? {} : Object.fromEntries(gateway.settingFields.filter((f) => idOf(f.key) && !/^\d+$/.test(idOf(f.key))).map((f) => [f.key, t.idNumbersOnly]))),
  };
  const shown = (key: string) => (tried ? problems[key] : undefined);

  return (
    <div className={alone ? undefined : "rounded-[var(--radius-card)] border border-line p-5"}>
      {!opensOnForm && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {!alone && <ProviderLogo code={gateway.code} name={name} />}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className={providerLogo(gateway.code) ? "sr-only" : "text-base font-medium text-ink"}>{name}</h3>
                {!connection ? (
                  <StatusBadge value="not_connected" tone="neutral" text={t.notConnected} />
                ) : connection.status === "invalid" ? (
                  <StatusBadge value="invalid" tone="danger" text={t.invalid} />
                ) : (
                  <StatusBadge value="connected" tone="success" text={t.connected} />
                )}
                {connection && (
                  <StatusBadge
                    value={connection.mode}
                    tone={connection.mode === "live" ? "info" : "warning"}
                    text={connection.mode === "live" ? t.modeLive : t.modeTest}
                  />
                )}
              </div>
              {connection && (
                <p className="mt-1 text-xs text-ink-soft">
                  {fmt(t.connectedSince, { date: formatDateTime(connection.connectedAt) })}
                </p>
              )}
            </div>
          </div>
          {canManage && mode === "view" && !connection && (
            <Button className="min-h-11" aria-label={fmt(t.connect, { name })} onClick={() => openForm("connect")}>
              {t.connectWord}
            </Button>
          )}
        </div>
      )}

      {connection?.status === "invalid" && mode === "view" && (
        <Alert variant="danger" className="mt-3">
          {fmt(t.invalidNote, { name })}
        </Alert>
      )}

      {connection && mode === "view" && (
        <div className="mt-4 space-y-3">
          {connection.mode === "test" && (
            <div className="rounded-[0.5rem] border border-accent/40 bg-accent-soft px-4 py-3 text-sm text-accent-dark">
              <p>{t.testNote}</p>
              <Button variant="outline" className="mt-2 min-h-11" disabled={openingPreview} onClick={openPreview}>
                <IconExternal className="size-4" aria-hidden />
                {openingPreview ? t.previewOpening : t.previewButton}
              </Button>
            </div>
          )}
          <p className={cn("text-sm", connection.lastWebhookAt ? "text-ink-soft" : "text-warning")}>
            {connection.lastWebhookAt
              ? fmt(t.lastWebhook, { date: formatDateTime(connection.lastWebhookAt) })
              : gateway.webhookSetup.automatic
                ? t.noWebhookYetAutomatic
                : t.noWebhookYet}
          </p>
          {(connection.notices ?? []).includes("customer_pays_fees") && (
            <p role="status" className="rounded-[0.5rem] border border-warning px-4 py-3 text-sm text-warning">
              {fmt(t.notice_customer_pays_fees, { name })}
            </p>
          )}
          <WebhookUrl gateway={gateway} url={connection.webhookUrl} />
          {gateway.refundsInGatewayDashboard && (
            <p className="text-sm text-ink-soft">{fmt(t.refundsInDashboard, { name })}</p>
          )}
          <p className="text-sm text-ink-soft">
            {fromAccount
              ? `${fmt(t.accountMethods, { name })}: ${connection.methods
                  .map((m) => (m === "card" ? cardName : walletName))
                  .join(" · ")}`
              : gateway.settingFields
                  .filter((f) => connection.settings[f.key])
                  .map((f) => `${textIn(f.label, locale)}: ${String(connection.settings[f.key])}`)
                  .join(" · ")}
          </p>
        </div>
      )}

      {canManage && connection && mode === "view" && (
        <div className="mt-4 flex flex-wrap gap-2">
          {fromAccount ? (
            <Button variant="outline" className="min-h-11" disabled={busy} onClick={recheck}>
              {busy ? t.rechecking : t.recheck}
            </Button>
          ) : (
            <Button variant="outline" className="min-h-11" onClick={() => openForm("ids")}>
              {t.editIds}
            </Button>
          )}
          <Button
            variant={connection.status === "invalid" ? "primary" : "outline"}
            className="min-h-11"
            onClick={() => openForm("connect")}
          >
            {t.replaceKeys}
          </Button>
          <Button
            variant="ghost"
            className="min-h-11 text-danger hover:bg-danger-soft"
            onClick={() => setDisconnecting(true)}
          >
            {t.disconnect}
          </Button>
        </div>
      )}

      {error && (
        <Alert variant="danger" className="mt-3">
          {error}
        </Alert>
      )}

      {(!connection || mode === "connect") && (
        <SetupGuide gateway={gateway} webhookUrl={connection?.webhookUrl ?? null} />
      )}

      {canManage && (mode === "connect" || mode === "ids") && (
        <form onSubmit={submit} noValidate className="mt-4 space-y-5 border-t border-line pt-4">
          {mode === "connect" && (
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-ink">{t.credentialsTitle}</legend>
              <p className="text-xs text-ink-soft">{t.credentialsHint}</p>
              {gateway.credentialFields.map((field) => (
                <TextInput
                  key={field.key}
                  label={textIn(field.label, locale)}
                  type={field.secret ? "password" : "text"}
                  placeholder={field.placeholder}
                  value={credentials[field.key] ?? ""}
                  onChange={(v) => setCredentials((c) => ({ ...c, [field.key]: v }))}
                  disabled={busy}
                  error={shown(field.key)}
                />
              ))}
            </fieldset>
          )}
          {!fromAccount && (
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-ink">{t.methodsTitle}</legend>
              <p className="text-xs text-ink-soft">{t.methodsHint}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {gateway.settingFields.map((field) => (
                  <TextInput
                    key={field.key}
                    label={textIn(field.label, locale)}
                    inputMode="numeric"
                    value={ids[field.key] ?? ""}
                    onChange={(v) => setIds((c) => ({ ...c, [field.key]: v }))}
                    disabled={busy}
                    error={shown(field.key)}
                  />
                ))}
              </div>
              {tried && noId && <p className="text-xs font-medium text-danger">{t.idMissing}</p>}
            </fieldset>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {!opensOnForm && (
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={busy}
                onClick={() => { setMode("view"); setCredentials({}); setError(null); }}
              >
                {common.cancel}
              </Button>
            )}
            <Button
              type="submit"
              className="min-h-11"
              disabled={busy}
            >
              {busy ? fmt(t.checking, { name }) : mode === "connect" ? t.submitConnect : t.saveIds}
            </Button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={disconnecting}
        title={fmt(t.disconnectTitle, { name })}
        description={fmt(t.disconnectDescription, { name })}
        confirmLabel={t.disconnect}
        cancelLabel={common.cancel}
        busyLabel={common.loading}
        destructive
        onCancel={() => setDisconnecting(false)}
        onConfirm={confirmDisconnect}
      />
    </div>
  );
}

function WebhookUrl({ gateway, url }: { gateway: PaymentGatewayInfo; url: string }) {
  const t = useT(STRINGS);
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium text-ink">{t.webhookTitle}</p>
      <div className="flex items-center gap-2 rounded-[0.5rem] border border-line bg-paper px-3 py-2">
        <code dir="ltr" className="min-w-0 flex-1 truncate text-xs text-ink">
          {url}
        </code>
        <CopyButton value={url} label={t.copyWebhook} />
      </div>
      <p className="text-xs text-ink-soft">
        {fmt(
          // A gateway refunded in its own dashboard (Fawaterak) has no refund events to subscribe to here.
          gateway.refundsInGatewayDashboard
            ? t.webhookHintNothingToPaste
            : gateway.webhookSetup.automatic
              ? t.webhookHintAutomatic
              : t.webhookHint,
          { field: gateway.webhookSetup.field, name: gateway.name }
        )}
      </p>
    </div>
  );
}

function SetupGuide({ gateway, webhookUrl }: { gateway: PaymentGatewayInfo; webhookUrl: string | null }) {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  return (
    <div className="mt-4 space-y-3 rounded-[0.5rem] bg-paper px-4 py-3">
      <p className="text-sm font-medium text-ink">{fmt(t.setupTitle, { name: gateway.name })}</p>
      <ol className="list-decimal space-y-1.5 ps-5 text-sm text-ink-soft">
        {textIn(gateway.setupSteps, locale).map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {webhookUrl && <WebhookUrl gateway={gateway} url={webhookUrl} />}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span className="text-ink-soft">{t.helpLinks}:</span>
        {gateway.helpLinks.map((link) => (
          <a
            key={link.url}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            {textIn(link.label, locale)}
            <IconExternal className="size-3.5" aria-hidden />
          </a>
        ))}
      </div>
    </div>
  );
}

function TextInput({
  label,
  value,
  onChange,
  disabled,
  type = "text",
  placeholder,
  inputMode,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  type?: "text" | "password";
  placeholder?: string;
  inputMode?: "numeric";
  error?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        dir="ltr"
        autoComplete="off"
        spellCheck={false}
        inputMode={inputMode}
        placeholder={placeholder}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="h-11"
      />
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function MethodList({
  methods,
  gateways,
  canManage,
  onForbidden,
  onSaved,
}: {
  methods: PaymentMethodEntry[];
  gateways: PaymentGatewayInfo[];
  canManage: boolean;
  onForbidden: () => void;
  onSaved: (next: PaymentMethodEntry[]) => void;
}) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  // Remounted (key) whenever the saved list changes, so the draft starts from it.
  const [draft, setDraft] = useState(methods);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameOf = (provider: string | null) => gateways.find((g) => g.code === provider)?.name ?? provider ?? "";
  const labelOf = (m: PaymentMethodEntry) =>
    m.method === "cod"
      ? t.methodCod
      : fmt(m.method === "card" ? t.methodCard : t.methodWallet, { name: nameOf(m.provider) });

  const dirty = JSON.stringify(draft.map((m) => [m.id, m.enabled])) !== JSON.stringify(methods.map((m) => [m.id, m.enabled]));
  useReportDirty(dirty);

  function move(index: number, delta: number) {
    setDraft((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const result = await apiClient.updatePaymentMethods(
        workspaceId,
        draft.map((m) => ({ id: m.id, enabled: m.enabled }))
      );
      toast.success(t.methodsSaved);
      onSaved(result.methods);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) onForbidden();
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3">
      <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
        {draft.map((m, index) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <label className={cn("flex min-h-11 flex-1 items-center gap-3", !m.available && "opacity-60")}>
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={m.enabled}
                // A method whose gateway is not connected cannot be switched on; one left on can be switched off.
                disabled={!canManage || busy || (!m.available && !m.enabled)}
                onChange={(e) => {
                  const on = e.target.checked;
                  // One gateway per method: switching this on switches off the
                  // same method on any other gateway.
                  setDraft((list) =>
                    list.map((x) =>
                      x.id === m.id
                        ? { ...x, enabled: on }
                        : on && m.method !== "cod" && x.method === m.method
                          ? { ...x, enabled: false }
                          : x
                    )
                  );
                }}
              />
              <span className="text-sm font-medium text-ink">{labelOf(m)}</span>
              {m.mode === "test" && m.method !== "cod" && (
                <StatusBadge value="test" tone="warning" text={t.modeTest} />
              )}
              {!m.available && <StatusBadge value="unavailable" tone="neutral" text={t.methodUnavailable} />}
            </label>
            {canManage && (
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  className="min-h-11 min-w-11"
                  aria-label={t.moveUp}
                  disabled={busy || index === 0}
                  onClick={() => move(index, -1)}
                >
                  <IconArrowUp className="size-4" aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-11 min-w-11"
                  aria-label={t.moveDown}
                  disabled={busy || index === draft.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <IconArrowDown className="size-4" aria-hidden />
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {error && <Alert variant="danger">{error}</Alert>}
      {canManage && (
        <div className="flex justify-end">
          <Button className="min-h-11" disabled={!dirty || busy} onClick={save}>
            {t.saveMethods}
          </Button>
        </div>
      )}
    </section>
  );
}
