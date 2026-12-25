import { useState, type FormEvent } from "react";
import { IconButton } from "@/components/IconButton";
import { IconCheck, IconCopy, IconDelete, IconEdit } from "@/components/icons";
import { Alert, Button, cn } from "@store-builder/ui";
import {
  ApiError,
  developersCreateApiKey,
  developersCreateWebhook,
  developersDeleteWebhook,
  developersListApiKeys,
  developersListWebhookDeliveries,
  developersListWebhooks,
  developersRedeliverWebhook,
  developersRevokeApiKey,
  developersRotateWebhookSecret,
  developersTestWebhook,
  developersUpdateWebhook,
  type ApiKeyDto,
  type ApiKeyScope,
  type WebhookDeliveryDto,
  type WebhookEndpointDto,
  type WebhookFilter,
  webhooksCreateEndpoint,
  webhooksCreateFiltered,
} from "@store-builder/api-client";
import { HelpMark } from "@/components/HelpMark";
import { apiClient, apiBaseUrl } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { usePlanFeatures } from "@/lib/usePlanFeatures";
import { useErrorMessage } from "@/lib/errorMessages";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { useToast } from "@/components/Toast";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DataState } from "@/components/DataState";
import { PlanFeatureNotice } from "@/components/PlanFeatureNotice";
import { WebhookDeliveryLog, WebhookEndpointNotes, WebhookFilterField } from "./WebhookExtras";
import { EditWebhookEndpointModal, WebhookHeadersField, WebhookHeadersNote, useWebhookHeaders } from "./WebhookEndpointFields";
import { MCP_ENABLED, PUBLIC_API_ACK_ENABLED, WEBHOOK_HEADERS_ENABLED } from "@/lib/features";
import { isAssistantKey } from "@/lib/assistantKeys";
import { AssistantsPanel } from "./AssistantsPanel";
import { ApiKeyAccessPicker, EMPTY_ACCESS, countExtraResources, scopesForAccess, type AccessMap } from "./ApiKeyAccessPicker";
import { TextField } from "@/components/Field";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/dates";
import { copyOrThrow } from "@/lib/clipboard";

/**
 * Settings → Developers: the API keys and webhook endpoints a merchant hands
 * to whoever connects their store to another system — a fulfilment partner, a
 * warehouse, a call centre. The integration itself is documented for that
 * developer in the backend's docs/public-api.md.
 *
 * Only the Owner and Workspace Manager roles carry api_keys.manage and
 * webhooks.manage (SYSTEM_ROLES in the backend's permissions.js); the
 * dashboard only sees the role key, so everyone else gets a note instead of
 * controls, and a 403 from the server turns the controls off too.
 *
 * The two secrets — a key, a signing secret — are shown exactly once, in a
 * box with a copy button, straight from the answer that created them. Nothing
 * here stores them or can show them again.
 *
 * Minting a key needs the plan feature api_access (the backend's
 * apiKeys/apiKeyRoutes, while PLAN_FEATURE_ENFORCEMENT is on): without it the
 * "New API key" button gives way to the plan notice, while the keys already
 * minted stay listed and can still be revoked — they keep working on any plan.
 */
const MANAGER_ROLES: ReadonlySet<string> = new Set(["owner", "workspace_manager"]);

const STRINGS = {
  en: {
    title: "Developers",
    description:
      "Connect your store to another system: a fulfilment partner, a warehouse, a call centre. It receives your orders as they change and sends their statuses back.",
    readOnly: "Only the store owner or a workspace manager can manage API keys and webhooks.",
    // API keys
    keysTitle: "API keys",
    keysHint: "Lets another system read your orders and update their status, with the role of the teammate who creates it.",
    newKey: "New API key",
    noKeys: "No API keys yet.",
    keyName: "Name",
    keyNameHint: "Who or what uses it, e.g. “Sharks fulfilment”.",
    access: "Access",
    readOnlyAccess: "Read orders",
    readOnlyAccessHint: "See orders and their shipments. Changes nothing.",
    readWriteAccess: "Read and update orders",
    readWriteAccessHint: "Also confirm, cancel, ship, deliver and mark COD cash collected.",
    posAccess: "Kitchen status (till system)",
    posAccessHint: "Lets a till mark an order received, preparing, ready or completed. It never moves the order's stage.",
    create: "Create",
    creating: "Creating…",
    cancel: "Cancel",
    done: "Done",
    keyCreatedTitle: "Copy your API key",
    keyCreatedBody: "The key is shown only this once. Store it safely and give it to the developer. If it's lost, revoke it and create another.",
    copy: "Copy",
    copied: "Copied",
    revoke: "Revoke",
    revoked: "Revoked",
    revokeTitle: "Revoke this key?",
    revokeBody: "“{name}” stops working immediately, and anything using it loses access. This can't be undone.",
    revoking: "Revoking…",
    keyRevoked: "API key revoked.",
    lastUsed: "Last used {when}",
    neverUsed: "Never used",
    createdBy: "Created by {name}",
    scopeRead: "read",
    scopeWrite: "write",
    scopeMore: "+{count} more",
    apiDocs: "API reference",
    // Webhooks
    hooksTitle: "Webhooks",
    hooksHint: "We send a signed request to your URL within seconds of a new order or a status change.",
    addEndpoint: "Add endpoint",
    noEndpoints: "No webhook endpoints yet.",
    url: "Endpoint URL",
    urlHint: "Must start with https://",
    events: "Events",
    allEvents: "All events",
    allEventsHint: "Including events added later.",
    alsoExplicit: "“All events” leaves these out. Tick them to receive them too:",
    customerDataMasked: "Customer details arrive masked: whoever last saved this address can't see them in full. They arrive in full once a teammate who can see customers in full saves the address again.",
    pickEvents: "Choose events",
    endpointCreatedTitle: "Copy your signing secret",
    endpointCreatedBody: "Your server uses it to check each request really came from us. It's shown only now and when you rotate it.",
    active: "Active",
    paused: "Paused",
    pause: "Pause",
    resume: "Resume",
    sendTest: "Send test",
    testing: "Sending…",
    testDelivered: "Test delivered. Your server answered {status}.",
    testFailed: "Test not delivered: {error}",
    deliveries: "Deliveries",
    editEndpoint: "Edit",
    rotate: "Rotate secret",
    rotateTitle: "Rotate the signing secret?",
    rotateBody: "The current secret stops working immediately. Update your server with the new one right after.",
    rotating: "Rotating…",
    remove: "Delete",
    removeTitle: "Delete this endpoint?",
    removeBody: "We stop sending to {url}, and its delivery history is deleted.",
    removing: "Deleting…",
    endpointRemoved: "Endpoint deleted.",
    // Deliveries
    deliveriesTitle: "Deliveries",
    deliveriesHint: "The latest 50. Failed deliveries are retried for about two days; redeliver sends one again now.",
    noDeliveries: "Nothing sent yet.",
    attempts: "{count} attempts",
    answered: "Answered {status}",
    nextTry: "Next try {when}",
    redeliver: "Redeliver",
    redelivering: "Sending…",
    payload: "Payload",
    close: "Close",
    status_pending: "Pending",
    status_delivered: "Delivered",
    status_failed: "Retrying",
    status_exhausted: "Gave up",
    // The status word a badge shows after its caption.
    badge_revoked: "Revoked",
    badge_active: "Active",
    badge_inactive: "Inactive",
    badge_pending: "Pending",
    badge_delivered: "Delivered",
    badge_failed: "Failed",
    badge_exhausted: "Exhausted",
  },
  ar: {
    title: "المطوّرين",
    description:
      "اربط متجرك بنظام آخر: شركة تجهيز طلبات، أو مخزن، أو مركز اتصال. تصله طلباتك فور تغيّرها، ويعيد إليك حالتها.",
    readOnly: "لا يدير مفاتيح الـ API والـ webhooks إلا صاحب المتجر أو مديره.",
    keysTitle: "مفاتيح الـ API",
    keysHint: "يتيح لنظام آخر قراءة طلباتك وتحديث حالتها، بصلاحيات عضو الفريق الذي أنشأه.",
    newKey: "مفتاح جديد",
    noKeys: "لا توجد مفاتيح API بعد.",
    keyName: "الاسم",
    keyNameHint: "من أو ما الذي يستخدمه، مثل «شاركس فولفيلمنت».",
    access: "الصلاحية",
    readOnlyAccess: "قراءة الطلبات",
    readOnlyAccessHint: "يعرض الطلبات وشحناتها، ولا يغيّر شيئًا.",
    readWriteAccess: "قراءة وتحديث الطلبات",
    readWriteAccessHint: "ويؤكد أيضًا ويلغي ويشحن ويسلّم ويسجل تحصيل مبلغ الدفع عند الاستلام.",
    posAccess: "حالة المطبخ (نظام الكاشير)",
    posAccessHint: "يتيح لنظام الكاشير أن يسجّل أن الطلب استُلم أو قيد التحضير أو جاهز أو اكتمل. لا يغيّر مرحلة الطلب.",
    create: "إنشاء",
    creating: "جارٍ الإنشاء…",
    cancel: "إلغاء",
    done: "تم",
    keyCreatedTitle: "انسخ المفتاح",
    keyCreatedBody: "يظهر المفتاح هذه المرة فقط. احفظه في مكان آمن وأرسله إلى المطوّر. إذا ضاع، فألغِه وأنشئ مفتاحًا آخر.",
    copy: "نسخ",
    copied: "تم النسخ",
    revoke: "إلغاء المفتاح",
    revoked: "ملغي",
    revokeTitle: "إلغاء هذا المفتاح؟",
    revokeBody: "يتوقف «{name}» عن العمل فورًا، ويفقد كل ما يستخدمه صلاحية الوصول. لا يمكن التراجع عن ذلك.",
    revoking: "جارٍ الإلغاء…",
    keyRevoked: "أُلغي مفتاح الـ API.",
    lastUsed: "آخر استخدام {when}",
    neverUsed: "لم يُستخدم بعد",
    createdBy: "عمله {name}",
    scopeRead: "قراءة",
    scopeWrite: "تحديث",
    scopeMore: "+{count} أنواع بيانات",
    apiDocs: "توثيق الـ API",
    hooksTitle: "الويب هوكس",
    hooksHint: "نرسل طلبًا موقّعًا إلى رابطك خلال ثوانٍ من أي طلب جديد أو تغيّر في حالته.",
    addEndpoint: "إضافة رابط",
    noEndpoints: "لا توجد روابط webhook بعد.",
    url: "الرابط",
    urlHint: "لازم يبدأ بـ https://",
    events: "الأحداث",
    allEvents: "كل الأحداث",
    allEventsHint: "بما فيها الأحداث التي تُضاف لاحقًا.",
    alsoExplicit: "«كل الأحداث» لا تشمل هذه الأحداث. حدّدها إن أردت أن تصلك أيضًا:",
    customerDataMasked: "تصل بيانات العملاء مخفية لأن من حفظ هذا العنوان آخر مرة لا يملك صلاحية عرضها كاملة. وتصل كاملة إذا حفظه من جديد عضو يملك هذه الصلاحية.",
    pickEvents: "اختر الأحداث",
    endpointCreatedTitle: "انسخ مفتاح التوقيع",
    endpointCreatedBody: "يستخدمه خادمك ليتحقق من أن كل طلب صادر منا فعلًا. يظهر الآن فقط، وعند تغييره.",
    active: "يعمل",
    paused: "متوقف",
    pause: "إيقاف",
    resume: "تشغيل",
    sendTest: "إرسال تجربة",
    testing: "جارٍ الإرسال…",
    testDelivered: "وصلت التجربة، ورد خادمك بـ {status}.",
    testFailed: "لم تصل التجربة: {error}",
    deliveries: "سجل الإرسال",
    editEndpoint: "تعديل",
    rotate: "تغيير مفتاح التوقيع",
    rotateTitle: "تغيّر مفتاح التوقيع؟",
    rotateBody: "يتوقف المفتاح السري الحالي عن العمل فورًا. حدّث خادمك بالمفتاح الجديد بعدها مباشرة.",
    rotating: "جارٍ التغيير…",
    remove: "حذف",
    removeTitle: "حذف هذا الرابط؟",
    removeBody: "نتوقف عن الإرسال إلى {url}، ويُحذف سجل إرساله.",
    removing: "جارٍ الحذف…",
    endpointRemoved: "حُذف الرابط.",
    deliveriesTitle: "سجل الإرسال",
    deliveriesHint: "آخر 50 عملية. نعيد محاولة ما لم يصل لمدة يومين تقريبًا، ويرسل «إعادة الإرسال» العملية مرة أخرى الآن.",
    noDeliveries: "لم يُرسل شيء بعد.",
    attempts: "{count} محاولات",
    answered: "رد بـ {status}",
    nextTry: "المحاولة الجاية {when}",
    redeliver: "إعادة الإرسال",
    redelivering: "جارٍ الإرسال…",
    payload: "المحتوى",
    close: "إغلاق",
    status_pending: "في الانتظار",
    status_delivered: "وصل",
    status_failed: "تُعاد المحاولة",
    status_exhausted: "وقفنا المحاولة",
    badge_revoked: "ملغي",
    badge_active: "يعمل",
    badge_inactive: "متوقف",
    badge_pending: "في الانتظار",
    badge_delivered: "وصل",
    badge_failed: "فشل",
    badge_exhausted: "المحاولات خلصت",
  },
} satisfies Messages;

type T = (typeof STRINGS)["en"];

const when = (iso: string) => formatDateTime(iso);

const DELIVERY_TONE = { pending: "warning", delivered: "success", failed: "warning", exhausted: "danger" } as const;

export function DevelopersSection() {
  const t = useT(STRINGS);
  const { currentWorkspace } = useWorkspace();
  const [forbidden, setForbidden] = useState(false);
  const canManage = MANAGER_ROLES.has(currentWorkspace?.role ?? "") && !forbidden;

  return (
    <section className="rounded-[var(--radius-card)] border border-line p-5">
      <div className="flex items-center gap-1.5">
        <h2 className="font-display text-base font-semibold text-ink">{t.title}</h2>
        <HelpMark>{t.description}</HelpMark>
      </div>
      {canManage ? (
        <div className="mt-6 space-y-8">
          {MCP_ENABLED && <AssistantsPanel onForbidden={() => setForbidden(true)} />}
          <ApiKeysPanel t={t} onForbidden={() => setForbidden(true)} />
          <WebhooksPanel t={t} onForbidden={() => setForbidden(true)} />
        </div>
      ) : (
        <Alert className="mt-4">{t.readOnly}</Alert>
      )}
    </section>
  );
}

/** The store's API keys on their own: their page in the app library (pages/apps). */
export function StoreApiKeys(props: { onForbidden: () => void; onChanged?: () => void }) {
  return <ApiKeysPanel t={useT(STRINGS)} {...props} />;
}

/**
 * The webhook addresses of one app of the library (pages/apps), told apart by
 * `match`. `adding` off: the app's own form adds them (Google Sheets).
 */
export function StoreWebhooks(props: { onForbidden: () => void; match: (url: string) => boolean; adding?: boolean; onChanged?: () => void }) {
  return <WebhooksPanel t={useT(STRINGS)} {...props} />;
}

/** A secret shown once, with a copy button. */
function SecretBox({ t, value }: { t: T; value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await copyOrThrow(value);
      setCopied(true);
    } catch {
      // No clipboard permission: the text is selectable, so it can still be copied by hand.
    }
  }
  return (
    <div className="flex items-center gap-2 rounded-md border border-line bg-paper p-2">
      <code dir="ltr" className="min-w-0 flex-1 select-all break-all font-mono text-xs text-ink" data-testid="secret-value">
        {value}
      </code>
      <IconButton icon={copied ? IconCheck : IconCopy} label={copied ? t.copied : t.copy} onClick={() => void copy()} />
    </div>
  );
}

// ---------------------------------------------------------------------
// API keys
// ---------------------------------------------------------------------

function ApiKeysPanel({ t, onForbidden, onChanged }: { t: T; onForbidden: () => void; /** A key was made or revoked. */ onChanged?: () => void }) {
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const keys = useAsync(async () => {
    try {
      const { apiKeys } = await developersListApiKeys(apiClient, workspaceId);
      // A connected assistant is listed in its own panel above.
      return MCP_ENABLED ? apiKeys.filter((key) => !isAssistantKey(key)) : apiKeys;
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) onForbidden();
      throw err;
    }
  }, [workspaceId]);
  // The plan's say on minting; listing and revoking never ask.
  const plan = usePlanFeatures();
  const minting = !plan.gated("api_access");
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<ApiKeyDto | null>(null);

  function reread() {
    onChanged?.();
    void keys.refresh({ silent: true });
  }

  return (
    <div data-search-anchor="api-keys">
      {/* The search's "kitchen status key" lands here: the new-key form offers orders:pos_status. */}
      <div className="flex flex-wrap items-start justify-between gap-3" data-search-anchor="api-key-pos-status">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="font-medium text-ink">{t.keysTitle}</h3>
            <HelpMark>{t.keysHint}</HelpMark>
          </div>
          <p className="text-sm text-ink-soft">
            <a
              href={`${apiBaseUrl.replace(/\/api\/v\d+\/?$/, "")}/public-docs`}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary hover:underline"
            >
              {t.apiDocs}
            </a>
          </p>
        </div>
        {minting && <Button onClick={() => setCreating(true)}>{t.newKey}</Button>}
      </div>

      {/* Without api_access on the plan: the notice instead of the button; the keys below stay. */}
      {!minting && <PlanFeatureNotice feature="api_access" className="mt-3" />}

      <div className="mt-3">
        <DataState
          loading={keys.loading}
          error={keys.error}
          empty={(keys.data ?? []).length === 0}
          emptyMessage={t.noKeys}
          onRetry={() => void keys.refresh()}
        >
          <ul className="divide-y divide-line rounded-md border border-line">
            {(keys.data ?? []).map((key) => (
              <li key={key.id} className={cn("flex flex-wrap items-center gap-3 p-3", key.revokedAt && "opacity-60")}>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">{key.name}</p>
                  <p className="text-xs text-ink-soft">
                    <code dir="ltr" className="font-mono">
                      {key.keyPrefix}…
                    </code>
                    {" · "}
                    {key.scopes.some((s) => s.startsWith("orders:") && s !== "orders:read" && s !== "orders:pos_status") ? `${t.scopeRead} + ${t.scopeWrite}` : t.scopeRead}
                    {key.scopes.includes("orders:pos_status") ? ` + ${t.posAccess}` : ""}
                    {countExtraResources(key.scopes) > 0 && (
                      <span title={key.scopes.join(", ")}> {fmt(t.scopeMore, { count: countExtraResources(key.scopes) })}</span>
                    )}
                    {" · "}
                    {key.lastUsedAt ? fmt(t.lastUsed, { when: when(key.lastUsedAt) }) : t.neverUsed}
                    {key.createdBy.fullName ? ` · ${fmt(t.createdBy, { name: key.createdBy.fullName })}` : ""}
                  </p>
                </div>
                {key.revokedAt ? (
                  <StatusBadge value="revoked" tone="neutral" label={t.revoked} text={t.badge_revoked} />
                ) : (
                  <Button size="sm" variant="outline" onClick={() => setRevoking(key)}>
                    {t.revoke}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </DataState>
      </div>

      <NewKeyModal
        t={t}
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={reread}
      />

      <ConfirmDialog
        open={revoking !== null}
        title={t.revokeTitle}
        description={revoking ? fmt(t.revokeBody, { name: revoking.name }) : undefined}
        confirmLabel={t.revoke}
        cancelLabel={t.cancel}
        busyLabel={t.revoking}
        destructive
        onCancel={() => setRevoking(null)}
        onConfirm={async () => {
          if (!revoking) return;
          try {
            await developersRevokeApiKey(apiClient, workspaceId, revoking.id);
          } catch (err) {
            throw new Error(errorMessage(err));
          }
          setRevoking(null);
          toast.success(t.keyRevoked);
          reread();
        }}
      />
    </div>
  );
}

function NewKeyModal({ t, open, onClose, onCreated }: { t: T; open: boolean; onClose: () => void; onCreated: () => void }) {
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const [name, setName] = useState("");
  const [write, setWrite] = useState(true);
  // orders:pos_status, offered while PUBLIC_API_ACK_ENABLED (VITE_PUBLIC_API_ACK_ENABLED).
  const [pos, setPos] = useState(false);
  const [access, setAccess] = useState<AccessMap>(EMPTY_ACCESS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);

  function close() {
    setName("");
    setWrite(true);
    setPos(false);
    setAccess(EMPTY_ACCESS);
    setError(null);
    setSecret(null);
    onClose();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const scopes: ApiKeyScope[] = [
        ...(write ? (["orders:read", "orders:write"] as ApiKeyScope[]) : (["orders:read"] as ApiKeyScope[])),
        ...(PUBLIC_API_ACK_ENABLED && pos ? (["orders:pos_status"] as ApiKeyScope[]) : []),
        ...scopesForAccess(access),
      ];
      const created = await developersCreateApiKey(apiClient, workspaceId, { name: name.trim(), scopes });
      setSecret(created.secret);
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (secret) {
    return (
      <Modal open={open} onClose={close} title={t.keyCreatedTitle} footer={<Button onClick={close}>{t.done}</Button>}>
        <p className="mb-3 text-sm text-ink-soft">{t.keyCreatedBody}</p>
        <SecretBox t={t} value={secret} />
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={close} title={t.newKey}>
      <form onSubmit={submit} className="space-y-4">
        <TextField
          label={t.keyName}
          hint={t.keyNameHint}
          value={name}
          maxLength={150}
          required
          onChange={(e) => setName(e.target.value)}
        />
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium text-ink">{t.access}</legend>
          {[
            { value: false, label: t.readOnlyAccess, hint: t.readOnlyAccessHint },
            { value: true, label: t.readWriteAccess, hint: t.readWriteAccessHint },
          ].map((option) => (
            <label key={String(option.value)} className="flex cursor-pointer items-start gap-2 rounded-md border border-line p-3">
              <input
                type="radio"
                name="api-key-access"
                className="mt-1"
                checked={write === option.value}
                onChange={() => setWrite(option.value)}
              />
              <span>
                <span className="block text-sm font-medium text-ink">{option.label}</span>
                <span className="block text-xs text-ink-soft">{option.hint}</span>
              </span>
            </label>
          ))}
          {PUBLIC_API_ACK_ENABLED && (
            <div className="flex items-center gap-1.5">
              <label className="flex cursor-pointer items-start gap-2 rounded-md border border-line p-3">
                <input type="checkbox" className="mt-1" checked={pos} onChange={(e) => setPos(e.target.checked)} />
                <span>
                  <span className="block text-sm font-medium text-ink">{t.posAccess}</span>
                </span>
              </label>
              <HelpMark>{t.posAccessHint}</HelpMark>
            </div>
          )}
        </fieldset>
        <ApiKeyAccessPicker value={access} onChange={setAccess} />
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close} disabled={busy}>
            {t.cancel}
          </Button>
          <Button type="submit" disabled={busy || name.trim() === ""}>
            {busy ? t.creating : t.create}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------
// Webhooks
// ---------------------------------------------------------------------

function WebhooksPanel({
  t,
  onForbidden,
  match = () => true,
  adding: mayAdd = true,
  onChanged,
}: {
  t: T;
  onForbidden: () => void;
  match?: (url: string) => boolean;
  adding?: boolean;
  onChanged?: () => void;
}) {
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const hooks = useAsync(async () => {
    try {
      return await developersListWebhooks(apiClient, workspaceId);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) onForbidden();
      throw err;
    }
  }, [workspaceId]);
  const [adding, setAdding] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [rotating, setRotating] = useState<WebhookEndpointDto | null>(null);
  const [rotatedSecret, setRotatedSecret] = useState<string | null>(null);
  const [removing, setRemoving] = useState<WebhookEndpointDto | null>(null);
  const [history, setHistory] = useState<WebhookEndpointDto | null>(null);
  // Editing an endpoint's address, topics and custom headers (WEBHOOK_HEADERS_ENABLED).
  const [editing, setEditing] = useState<WebhookEndpointDto | null>(null);

  const endpoints = (hooks.data?.endpoints ?? []).filter((endpoint) => match(endpoint.url));
  function changed() {
    void hooks.refresh({ silent: true });
    onChanged?.();
  }
  // "*" may sit beside the events it leaves out (order.accepted): "All events + order.accepted".
  const eventLabel = (events: string[]) =>
    events.includes("*") ? [t.allEvents, ...events.filter((e) => e !== "*")].join(" + ") : events.join(", ");

  async function sendTest(endpoint: WebhookEndpointDto) {
    setTesting(endpoint.id);
    try {
      const delivery = await developersTestWebhook(apiClient, workspaceId, endpoint.id);
      if (delivery.status === "delivered") {
        toast.success(fmt(t.testDelivered, { status: String(delivery.lastResponseStatus) }));
      } else {
        toast.error(fmt(t.testFailed, { error: delivery.lastError ?? String(delivery.lastResponseStatus) }));
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setTesting(null);
    }
  }

  async function setActive(endpoint: WebhookEndpointDto, isActive: boolean) {
    try {
      await developersUpdateWebhook(apiClient, workspaceId, endpoint.id, { isActive });
      changed();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div data-search-anchor="webhooks">
      {/* The search's "order.accepted" lands here: the add-endpoint form offers it beside "All events". */}
      <div className="flex flex-wrap items-start justify-between gap-3" data-search-anchor="webhook-accepted-event">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="font-medium text-ink">{t.hooksTitle}</h3>
            <HelpMark>{t.hooksHint}</HelpMark>
          </div>
        </div>
        {mayAdd && <Button onClick={() => setAdding(true)}>{t.addEndpoint}</Button>}
      </div>

      <div className="mt-3">
        <DataState
          loading={hooks.loading}
          error={hooks.error}
          empty={endpoints.length === 0}
          emptyMessage={t.noEndpoints}
          onRetry={() => void hooks.refresh()}
        >
          <ul className="divide-y divide-line rounded-md border border-line">
            {endpoints.map((endpoint) => (
              <li key={endpoint.id} className="space-y-2 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <code dir="ltr" className="min-w-0 flex-1 break-all font-mono text-sm text-ink">
                    {endpoint.url}
                  </code>
                  <StatusBadge
                    value={endpoint.isActive ? "active" : "inactive"}
                    label={endpoint.isActive ? t.active : t.paused}
                    text={endpoint.isActive ? t.badge_active : t.badge_inactive}
                  />
                </div>
                <p className="text-xs text-ink-soft">
                  {eventLabel(endpoint.events)} ·{" "}
                  <code dir="ltr" className="font-mono">
                    {endpoint.secretHint}
                  </code>
                </p>
                {endpoint.sendsCustomerData === false && <p className="text-xs text-warning">{t.customerDataMasked}</p>}
                <WebhookEndpointNotes endpoint={endpoint} />
                {WEBHOOK_HEADERS_ENABLED && <WebhookHeadersNote endpoint={endpoint} />}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" disabled={testing === endpoint.id} onClick={() => sendTest(endpoint)}>
                    {testing === endpoint.id ? t.testing : t.sendTest}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setHistory(endpoint)}>
                    {t.deliveries}
                  </Button>
                  {WEBHOOK_HEADERS_ENABLED && (
                    <IconButton icon={IconEdit} label={t.editEndpoint} variant="outline" onClick={() => setEditing(endpoint)} />
                  )}
                  <Button size="sm" variant="outline" onClick={() => setActive(endpoint, !endpoint.isActive)}>
                    {endpoint.isActive ? t.pause : t.resume}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setRotating(endpoint)}>
                    {t.rotate}
                  </Button>
                  <IconButton icon={IconDelete} label={t.remove} onClick={() => setRemoving(endpoint)} />
                </div>
              </li>
            ))}
          </ul>
        </DataState>
      </div>

      {endpoints.length > 0 && <WebhookDeliveryLog />}

      {WEBHOOK_HEADERS_ENABLED && editing && (
        <EditWebhookEndpointModal
          key={editing.id}
          endpoint={editing}
          events={hooks.data?.events ?? []}
          explicitOnly={hooks.data?.explicitOnly ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            changed();
          }}
        />
      )}

      <NewEndpointModal
        t={t}
        open={adding}
        events={hooks.data?.events ?? []}
        explicitOnly={hooks.data?.explicitOnly ?? []}
        onClose={() => setAdding(false)}
        onCreated={() => changed()}
      />

      <ConfirmDialog
        open={rotating !== null}
        title={t.rotateTitle}
        description={t.rotateBody}
        confirmLabel={t.rotate}
        cancelLabel={t.cancel}
        busyLabel={t.rotating}
        onCancel={() => setRotating(null)}
        onConfirm={async () => {
          if (!rotating) return;
          try {
            const { signingSecret } = await developersRotateWebhookSecret(apiClient, workspaceId, rotating.id);
            setRotatedSecret(signingSecret);
          } catch (err) {
            throw new Error(errorMessage(err));
          }
          setRotating(null);
          changed();
        }}
      />

      <Modal
        open={rotatedSecret !== null}
        onClose={() => setRotatedSecret(null)}
        title={t.endpointCreatedTitle}
        footer={<Button onClick={() => setRotatedSecret(null)}>{t.done}</Button>}
      >
        <p className="mb-3 text-sm text-ink-soft">{t.endpointCreatedBody}</p>
        {rotatedSecret && <SecretBox t={t} value={rotatedSecret} />}
      </Modal>

      <ConfirmDialog
        open={removing !== null}
        title={t.removeTitle}
        description={removing ? fmt(t.removeBody, { url: removing.url }) : undefined}
        confirmLabel={t.remove}
        cancelLabel={t.cancel}
        busyLabel={t.removing}
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          try {
            await developersDeleteWebhook(apiClient, workspaceId, removing.id);
          } catch (err) {
            throw new Error(errorMessage(err));
          }
          setRemoving(null);
          toast.success(t.endpointRemoved);
          changed();
        }}
      />

      {history && <DeliveriesModal t={t} endpoint={history} onClose={() => setHistory(null)} />}
    </div>
  );
}

function NewEndpointModal({
  t,
  open,
  events,
  explicitOnly = [],
  onClose,
  onCreated,
}: {
  t: T;
  open: boolean;
  events: Array<{ name: string; description: string }>;
  /** Events "*" leaves out: offered beside "All events" too. */
  explicitOnly?: string[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const [url, setUrl] = useState("");
  const [all, setAll] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  // With "All events": the events "*" leaves out that are wanted as well.
  const [alsoPicked, setAlsoPicked] = useState<string[]>([]);
  const [filter, setFilter] = useState<WebhookFilter | null>(null);
  // Custom headers the receiver asks for; no rows and nothing sent while the feature is off.
  const headers = useWebhookHeaders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);

  function close() {
    setUrl("");
    setAll(true);
    setPicked([]);
    setAlsoPicked([]);
    setFilter(null);
    headers.reset();
    setError(null);
    setSecret(null);
    onClose();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    // Checked before anything is sent: a row with a problem says so in place.
    const customHeaders = WEBHOOK_HEADERS_ENABLED ? headers.build() : [];
    if (!customHeaders) return;
    setBusy(true);
    setError(null);
    try {
      const body = { url: url.trim(), events: all ? ["*", ...alsoPicked] : picked };
      const created =
        customHeaders.length > 0
          ? await webhooksCreateEndpoint(apiClient, workspaceId, { ...body, ...(filter ? { filter } : {}), customHeaders })
          : filter
            ? await webhooksCreateFiltered(apiClient, workspaceId, { ...body, filter })
            : await developersCreateWebhook(apiClient, workspaceId, body);
      setSecret(created.signingSecret);
      onCreated();
    } catch (err) {
      // A refused header says why on its own row; anything else goes above the buttons.
      if (!(WEBHOOK_HEADERS_ENABLED && headers.fromServer(err))) setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (secret) {
    return (
      <Modal open={open} onClose={close} title={t.endpointCreatedTitle} footer={<Button onClick={close}>{t.done}</Button>}>
        <p className="mb-3 text-sm text-ink-soft">{t.endpointCreatedBody}</p>
        <SecretBox t={t} value={secret} />
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={close} title={t.addEndpoint}>
      <form onSubmit={submit} className="space-y-4">
        <TextField
          label={t.url}
          note={t.urlHint}
          type="url"
          dir="ltr"
          placeholder="https://"
          value={url}
          required
          onChange={(e) => setUrl(e.target.value)}
        />
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium text-ink">{t.events}</legend>
          <label className="flex cursor-pointer items-start gap-2">
            <input type="radio" name="webhook-events" className="mt-1" checked={all} onChange={() => setAll(true)} />
            <span>
              <span className="block text-sm text-ink">{t.allEvents}</span>
              <span className="block text-xs text-ink-soft">{t.allEventsHint}</span>
            </span>
          </label>
          {all && events.some((event) => explicitOnly.includes(event.name)) && (
            <div className="ms-6 space-y-2">
              <p className="text-xs text-ink-soft">{t.alsoExplicit}</p>
              {events
                .filter((event) => explicitOnly.includes(event.name))
                .map((event) => (
                  <label key={event.name} className="flex cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={alsoPicked.includes(event.name)}
                      onChange={(e) =>
                        setAlsoPicked((prev) => (e.target.checked ? [...prev, event.name] : prev.filter((n) => n !== event.name)))
                      }
                    />
                    <span>
                      <code dir="ltr" className="block font-mono text-sm text-ink">
                        {event.name}
                      </code>
                      <span className="block text-xs text-ink-soft">{event.description}</span>
                    </span>
                  </label>
                ))}
            </div>
          )}
          <label className="flex cursor-pointer items-start gap-2">
            <input type="radio" name="webhook-events" className="mt-1" checked={!all} onChange={() => setAll(false)} />
            <span className="text-sm text-ink">{t.pickEvents}</span>
          </label>
          {!all && (
            <div className="ms-6 space-y-2">
              {events.map((event) => (
                <label key={event.name} className="flex cursor-pointer items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={picked.includes(event.name)}
                    onChange={(e) =>
                      setPicked((prev) => (e.target.checked ? [...prev, event.name] : prev.filter((n) => n !== event.name)))
                    }
                  />
                  <span>
                    <code dir="ltr" className="block font-mono text-sm text-ink">
                      {event.name}
                    </code>
                    <span className="block text-xs text-ink-soft">{event.description}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <WebhookFilterField value={filter} onChange={setFilter} />
        {WEBHOOK_HEADERS_ENABLED && (
          <WebhookHeadersField rows={headers.rows} errors={headers.errors} onChange={headers.setRows} onErrorsChange={headers.setErrors} />
        )}
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close} disabled={busy}>
            {t.cancel}
          </Button>
          <Button type="submit" disabled={busy || url.trim() === "" || (!all && picked.length === 0)}>
            {busy ? t.creating : t.create}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function DeliveriesModal({ t, endpoint, onClose }: { t: T; endpoint: WebhookEndpointDto; onClose: () => void }) {
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const deliveries = useAsync(
    () => developersListWebhookDeliveries(apiClient, workspaceId, endpoint.id, { limit: 50 }),
    [workspaceId, endpoint.id]
  );
  const [sending, setSending] = useState<string | null>(null);

  async function redeliver(delivery: WebhookDeliveryDto) {
    setSending(delivery.id);
    try {
      const result = await developersRedeliverWebhook(apiClient, workspaceId, endpoint.id, delivery.id);
      deliveries.setData((prev) => (prev ?? []).map((d) => (d.id === result.id ? result : d)));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(null);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={t.deliveriesTitle}
      description={t.deliveriesHint}
      className="max-w-2xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          {t.close}
        </Button>
      }
    >
      <DataState
        loading={deliveries.loading}
        error={deliveries.error}
        empty={(deliveries.data ?? []).length === 0}
        emptyMessage={t.noDeliveries}
        onRetry={() => void deliveries.refresh()}
      >
        <ul className="divide-y divide-line">
          {(deliveries.data ?? []).map((delivery) => (
            <li key={delivery.id} className="space-y-1 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <code dir="ltr" className="font-mono text-sm text-ink">
                  {delivery.eventType}
                </code>
                <StatusBadge
                  value={delivery.status}
                  tone={DELIVERY_TONE[delivery.status]}
                  label={t[`status_${delivery.status}`]}
                  text={t[`badge_${delivery.status}`]}
                />
                <span className="ms-auto text-xs text-ink-soft">{when(delivery.createdAt)}</span>
              </div>
              <p className="text-xs text-ink-soft">
                {fmt(t.attempts, { count: delivery.attemptCount })}
                {delivery.lastResponseStatus !== null && ` · ${fmt(t.answered, { status: delivery.lastResponseStatus })}`}
                {delivery.lastError && ` · ${delivery.lastError}`}
                {delivery.nextAttemptAt && delivery.status === "failed" && ` · ${fmt(t.nextTry, { when: when(delivery.nextAttemptAt) })}`}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <details className="min-w-0 flex-1 text-xs">
                  <summary className="cursor-pointer text-ink-soft">{t.payload}</summary>
                  <pre dir="ltr" className="mt-1 max-h-60 overflow-auto rounded bg-paper p-2 font-mono text-[11px] text-ink">
                    {JSON.stringify(delivery.payload, null, 2)}
                  </pre>
                </details>
                {delivery.status !== "delivered" && (
                  <Button size="sm" variant="outline" disabled={sending === delivery.id} onClick={() => redeliver(delivery)}>
                    {sending === delivery.id ? t.redelivering : t.redeliver}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </DataState>
    </Modal>
  );
}
