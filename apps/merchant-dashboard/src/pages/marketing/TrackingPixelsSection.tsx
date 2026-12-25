import {
  PINTEREST_AD_ACCOUNT_ID,
  X_CAPI_TOKEN,
  pinterestAdAccountIdOf,
  pinterestPixelConfig,
  xEventIdProblems,
  xEventIdsOf,
  xPixelConfig,
  type XPixelEvent,
} from "@store-builder/api-client";
import { HelpMark } from "@/components/HelpMark";
import { BrandMark } from "@/components/BrandMark";
import { AD_PIXELS_ENABLED } from "@/lib/features";
import { AdPlatformCapiFields, BrowserOnlyPixelNote, XEventIdsField, isServerAdPlatform, useAdPlatformIdField } from "./AdPlatformPixelFields";
import { PinterestCapiFields } from "./PinterestCapiFields";
import { PlatformIcon } from "./PlatformIcon";
import { PLATFORM_META, isExtraPlatform, platformName } from "./pixelPlatforms";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { IconBroadcast, IconDelete, IconEdit, IconPlus, IconSend } from "@/components/icons";
import { Alert, Button, Card } from "@store-builder/ui";
import {
  funnelsList,
  trackingPixelsCreate,
  trackingPixelsDelete,
  trackingPixelsList,
  trackingPixelsSendTest,
  trackingPixelsUpdate,
  type TrackingPixelDto,
  type TrackingPixelPlatform,
  type TrackingPixelPlatformInfo,
  type TrackingPixelScopeType,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { getFieldErrors } from "@/lib/errors";
import { useErrorMessage } from "@/lib/errorMessages";
import { formatRelativeTime } from "@/lib/relativeTime";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { DataState } from "@/components/DataState";
import { ListSkeleton } from "@/components/list";
import { DataTable, type Column } from "@/components/DataTable";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Field, TextField } from "@/components/Field";
import { IconSelect } from "@/components/IconSelect";
import { Select } from "@/components/Select";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";

const STRINGS = {
  en: {
    title: "Pixels and tags",
    description:
      "Any number of pixels per platform, each on the whole store or only some funnels or products. The store sends page view, product view, add to cart, checkout started and purchase (with the real order total) by itself.",
    add: "Add pixel",
    pickTitle: "Where do you advertise?",
    pickBody: "Pick the platform and paste its pixel ID. The store sends it every visit, add to cart and order by itself.",
    connect: "Connect",
    more: "More platforms",
    capiWarning:
      "Not sure what the Conversions API is? Leave it off. If the same pixel is also connected somewhere else, turning it on can count every order twice.",
    colPlatform: "Platform",
    colId: "ID",
    colCapi: "Server events",
    colScope: "Applies to",
    colStatus: "Status",
    capiOn: "On",
    capiOff: "Off",
    capiNone: "Browser only",
    capiError: "Last send failed: {error}",
    capiLast: "Last sent {when}",
    scopeAll: "Whole store",
    scopeFunnels: "{n} funnel(s)",
    scopeProducts: "{n} product(s)",
    active: "Active",
    paused: "Paused",
    edit: "Edit",
    delete: "Delete",
    pause: "Pause",
    resume: "Resume",
    addTitle: "Add a pixel",
    connectTitle: "Connect {name}",
    editTitle: "Edit {name}",
    platform: "Platform",
    pixelId: "Pixel / tag ID",
    invalid: "That doesn't look like a valid ID for this platform.",
    idExample: "e.g. {id}",
    idRequired: "Paste the pixel ID first.",
    label: "Note",
    labelHint: "Only you see this, e.g. the ad account it belongs to.",
    capiEnabled: "Also send orders from the server (Conversions API)",
    capiToken: "Access token",
    capiTokenKeep: "A token is saved ({mask}). Leave empty to keep it.",
    capiTokenGa4: "For GA4 this is the Measurement Protocol API secret.",
    capiTokenRequired: "Paste the token to turn server events on.",
    testCode: "Test event code",
    testCodeHint: "Optional. While set, server events show up under Test events instead of counting as real ones.",
    adsLabel: "Ads conversion label",
    adsLabelHint: "For a Google Ads ID (AW-…): the label of the purchase conversion.",
    scope: "Applies to",
    chooseFunnels: "Choose funnels",
    chooseProducts: "Choose products",
    scopeEmpty: "Nothing to choose from yet.",
    scopeRequired: "Choose at least one.",
    save: "Save",
    saveAnother: "Save and add another",
    saving: "Saving…",
    cancel: "Cancel",
    created: "Pixel added. It is live on your store now.",
    createdAnother: "Pixel added. Paste the next one.",
    updated: "Pixel saved.",
    deleted: "Pixel removed.",
    deleteTitle: "Remove this pixel?",
    deleteBody: "{name} {id} will stop receiving events from your store.",
    deleting: "Removing…",
    test: "Send test event",
    testOk: "Test event accepted by {name}.",
    testOkCode: "Test event accepted. Look under Test events in {name}.",
    testFailed: "{name} refused the test event: {error}",
  },
  ar: {
    title: "البيكسلات والأكواد",
    description:
      "أي عدد من البيكسلات لكل منصة، كل واحد على المتجر كله أو على قموع أو منتجات محددة فقط. يرسل المتجر وحده: فتح صفحة، مشاهدة منتج، إضافة للسلة، بدء الطلب، والشراء بقيمة الطلب الحقيقية.",
    add: "إضافة بيكسل",
    pickTitle: "أين تعلن؟",
    pickBody: "اختر المنصة والصق رقم البيكسل الخاص بها. يرسل إليها المتجر تلقائيًا كل زيارة وإضافة إلى السلة وطلب.",
    connect: "ربط",
    more: "منصات أخرى",
    capiWarning:
      "لا تعرف ما هو الـ Conversions API؟ اتركه مغلقًا. إذا كان البيكسل نفسه مربوطًا في مكان آخر، فقد يحسب تشغيله كل طلب مرتين.",
    colPlatform: "المنصة",
    colId: "المعرّف",
    colCapi: "أحداث السيرفر",
    colScope: "يعمل على",
    colStatus: "الحالة",
    capiOn: "مفعّل",
    capiOff: "مغلق",
    capiNone: "المتصفح فقط",
    capiError: "فشل آخر إرسال: {error}",
    capiLast: "آخر إرسال {when}",
    scopeAll: "المتجر كله",
    scopeFunnels: "{n} قمع",
    scopeProducts: "{n} منتج",
    active: "يعمل",
    paused: "متوقف",
    edit: "تعديل",
    delete: "حذف",
    pause: "إيقاف",
    resume: "تشغيل",
    addTitle: "إضافة بيكسل",
    connectTitle: "ربط {name}",
    editTitle: "تعديل {name}",
    platform: "المنصة",
    pixelId: "معرّف البيكسل / الكود",
    invalid: "هذا المعرّف لا يبدو صحيحًا لهذه المنصة.",
    idExample: "مثال: {id}",
    idRequired: "الصق معرّف البيكسل أولًا.",
    label: "ملاحظة",
    labelHint: "تظهر لك فقط، مثل الحساب الإعلاني التابع له.",
    capiEnabled: "إرسال الطلبات من السيرفر أيضًا (Conversions API)",
    capiToken: "رمز الوصول (Access token)",
    capiTokenKeep: "يوجد رمز محفوظ ({mask}). اتركه فارغًا للإبقاء عليه.",
    capiTokenGa4: "في GA4 هذا هو المفتاح السري (API secret) الخاص بـ Measurement Protocol.",
    capiTokenRequired: "الصق الرمز لتفعيل أحداث السيرفر.",
    testCode: "كود الأحداث التجريبية",
    testCodeHint: "اختياري. طالما هو موجود تظهر أحداث السيرفر في Test events ولا تُحسب كأحداث حقيقية.",
    adsLabel: "وسم التحويل للإعلانات (Conversion label)",
    adsLabelHint: "لمعرّف Google Ads (AW-…): وسم (label) تحويل الشراء.",
    scope: "يعمل على",
    chooseFunnels: "اختر القموع",
    chooseProducts: "اختر المنتجات",
    scopeEmpty: "لا يوجد ما تختار منه بعد.",
    scopeRequired: "اختر واحدًا على الأقل.",
    save: "حفظ",
    saveAnother: "حفظ وإضافة آخر",
    saving: "جارٍ الحفظ…",
    cancel: "إلغاء",
    created: "تمت إضافة البيكسل وهو يعمل على متجرك الآن.",
    createdAnother: "تمت إضافة البيكسل. الصق التالي.",
    updated: "تم حفظ البيكسل.",
    deleted: "تم حذف البيكسل.",
    deleteTitle: "حذف هذا البيكسل؟",
    deleteBody: "سيتوقف {name} {id} عن استقبال الأحداث من متجرك.",
    deleting: "جارٍ الحذف…",
    test: "إرسال حدث تجريبي",
    testOk: "{name} قبل الحدث التجريبي.",
    testOkCode: "تم قبول الحدث التجريبي. ستجده في Test events داخل {name}.",
    testFailed: "{name} رفض الحدث التجريبي: {error}",
  },
} satisfies Messages;

type T = Record<keyof (typeof STRINGS)["en"], string>;

interface FormState {
  platform: TrackingPixelPlatform;
  pixelId: string;
  label: string;
  capiEnabled: boolean;
  capiToken: string;
  testEventCode: string;
  adsConversionLabel: string;
  /** Pinterest's Conversions API needs the ad account (config.adAccountId). */
  adAccountId: string;
  /** X's event ID per standard event (config.eventIds). */
  xEventIds: Record<XPixelEvent, string>;
  scopeType: TrackingPixelScopeType;
  scopeIds: string[];
}

const emptyForm = (): FormState => ({
  platform: "meta",
  pixelId: "",
  label: "",
  capiEnabled: false,
  capiToken: "",
  testEventCode: "",
  adsConversionLabel: "",
  adAccountId: "",
  xEventIds: xEventIdsOf(null),
  scopeType: "all",
  scopeIds: [],
});

const formOf = (p: TrackingPixelDto): FormState => ({
  platform: p.platform,
  pixelId: p.pixelId,
  label: p.label ?? "",
  capiEnabled: p.capiEnabled,
  capiToken: "",
  testEventCode: p.testEventCode ?? "",
  adsConversionLabel: p.config.adsConversionLabel ?? "",
  adAccountId: pinterestAdAccountIdOf(p),
  xEventIds: xEventIdsOf(p),
  scopeType: p.scope.type,
  scopeIds: p.scope.ids,
});

/** Marketing → Tracking tools: the store's pixels and tags. */
export function TrackingPixelsSection({
  onEventsChanged,
  onCount,
  platform,
}: {
  /** Only this platform's pixels, and a new one goes on it: its page in the app library (pages/apps). */
  platform?: TrackingPixelPlatform;
  onEventsChanged?: () => void;
  /**
   * How many pixels the store has, and how many send server events, once
   * known: the page shows the rest of its tools only where they say something.
   */
  onCount?: (count: number, serverCount: number) => void;
} = {}) {
  const t = useT(STRINGS);
  const toast = useToast();
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const { data, error, loading, refresh } = useAsync(() => trackingPixelsList(apiClient, workspaceId), [workspaceId]);
  // A pixel to edit, or a new one: "picked" when its platform was pressed on the page, so the form doesn't ask again.
  const [editing, setEditing] = useState<TrackingPixelDto | { platform: TrackingPixelPlatform; picked: boolean } | null>(null);
  // Bumped by "Save and add another", so the next pixel starts from an empty form.
  const [round, setRound] = useState(0);
  const pixels = (data?.pixels ?? []).filter((p) => !platform || p.platform === platform);
  const count = data ? pixels.length : undefined;
  const serverCount = pixels.filter((p) => p.capiEnabled && p.capiSupported).length;
  useEffect(() => {
    if (count !== undefined) onCount?.(count, serverCount);
  }, [count, serverCount, onCount]);
  const [deleting, setDeleting] = useState<TrackingPixelDto | null>(null);

  async function toggleActive(pixel: TrackingPixelDto) {
    try {
      await trackingPixelsUpdate(apiClient, workspaceId, pixel.id, { isActive: !pixel.isActive });
      await refresh({ silent: true });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const [testing, setTesting] = useState<string | null>(null);

  async function sendTest(pixel: TrackingPixelDto) {
    const name = platformName(pixel.platform);
    setTesting(pixel.id);
    try {
      const result = await trackingPixelsSendTest(apiClient, workspaceId, pixel.id);
      if (result.ok) toast.success(fmt(result.usedTestCode ? t.testOkCode : t.testOk, { name }));
      else toast.error(fmt(t.testFailed, { name, error: result.error ?? "" }));
      await refresh({ silent: true });
      onEventsChanged?.();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setTesting(null);
    }
  }

  const columns: Column<TrackingPixelDto>[] = [
    {
      key: "platform",
      header: t.colPlatform,
      cell: (p) => (
        <div className="flex items-start gap-2.5">
          <BrandMark
            code={p.platform}
            label={platformName(p.platform)}
            fallback={
              <>
                <PlatformIcon platform={p.platform} className="mt-px text-ink" />
                <span className="font-medium text-ink">{platformName(p.platform)}</span>
              </>
            }
          />
          <div className="min-w-0">
            {p.label && <div className="text-xs text-ink-soft">{p.label}</div>}
          </div>
        </div>
      ),
    },
    {
      key: "id",
      header: t.colId,
      cell: (p) => (
        <code dir="ltr" className="break-all font-mono text-xs text-ink">
          {p.pixelId}
        </code>
      ),
    },
    {
      key: "capi",
      header: t.colCapi,
      cell: (p) =>
        !p.capiSupported ? (
          <span className="text-xs text-ink-soft">{t.capiNone}</span>
        ) : (
          <div>
            <StatusBadge value={p.capiEnabled ? "on" : "off"} tone={p.capiEnabled ? (p.lastError ? "danger" : "success") : "neutral"} text={p.capiEnabled ? t.capiOn : t.capiOff} />
            {p.capiEnabled && p.lastError && (
              <div className="mt-1 max-w-56 text-xs text-danger">{fmt(t.capiError, { error: p.lastError })}</div>
            )}
            {p.capiEnabled && !p.lastError && p.lastSentAt && (
              <div className="mt-1 text-xs text-ink-soft">{fmt(t.capiLast, { when: formatRelativeTime(p.lastSentAt) })}</div>
            )}
          </div>
        ),
    },
    {
      key: "scope",
      header: t.colScope,
      cell: (p) =>
        p.scope.type === "all"
          ? t.scopeAll
          : fmt(p.scope.type === "funnels" ? t.scopeFunnels : t.scopeProducts, { n: p.scope.ids.length }),
    },
    {
      key: "status",
      header: t.colStatus,
      cell: (p) => <StatusBadge value={p.isActive ? "active" : "paused"} tone={p.isActive ? "success" : "neutral"} text={p.isActive ? t.active : t.paused} />,
    },
    {
      key: "actions",
      header: "",
      align: "end",
      cell: (p) => (
        <div className="flex items-center justify-end gap-1">
          {p.capiEnabled && p.capiSupported && (
            <Button size="sm" variant="ghost" aria-label={t.test} title={t.test} disabled={testing === p.id} onClick={() => void sendTest(p)}>
              <IconSend className="size-4" aria-hidden />
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => void toggleActive(p)}>
            {p.isActive ? t.pause : t.resume}
          </Button>
          <Button size="sm" variant="ghost" aria-label={t.edit} onClick={() => setEditing(p)}>
            <IconEdit className="size-4" aria-hidden />
          </Button>
          <Button size="sm" variant="ghost" aria-label={t.delete} onClick={() => setDeleting(p)}>
            <IconDelete className="size-4 text-danger" aria-hidden />
          </Button>
        </div>
      ),
    },
  ];

  const atLimit = Boolean(data && data.pixels.length >= data.limit);

  // The platforms a new pixel can go on: the extra ones only while their switch is on (lib/features).
  const offered = (data?.platforms ?? []).filter((item) => AD_PIXELS_ENABLED || !isExtraPlatform(item.name));
  const empty = Boolean(data && pixels.length === 0);

  // On the platform's own page its name and what a pixel does are said above: the way in is one button.
  const alone = empty && platform !== undefined;

  return (
    <Card className="gap-0 p-4 sm:p-5">
      {!alone && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
                <IconBroadcast className="size-4 text-primary" aria-hidden />
                {empty ? t.pickTitle : t.title}
              </h2>
              <HelpMark>{t.description}</HelpMark>
            </div>
            {empty && <p className="mt-1 text-sm text-ink-soft">{t.pickBody}</p>}
          </div>
          {!empty && (
            <Button size="sm" onClick={() => setEditing({ platform: platform ?? "meta", picked: platform !== undefined })} disabled={!data || atLimit}>
              <IconPlus className="size-4" aria-hidden />
              {t.add}
            </Button>
          )}
        </div>
      )}

      <div className={alone ? undefined : "mt-4"}>
        <DataState skeleton={<ListSkeleton rows={3} />} loading={loading} error={error} onRetry={() => void refresh()}>
          {alone ? (
            <>
              <p className="max-w-prose text-sm leading-6 text-ink">{t.description}</p>
              <Button className="mt-4" onClick={() => setEditing({ platform, picked: true })}>
                {fmt(t.connectTitle, { name: platformName(platform) })}
              </Button>
            </>
          ) : empty ? (
            // No pixel yet: the platforms themselves are the way in — one press opens the form on that platform.
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {offered.map((item) => (
                <li key={item.name}>
                  <button
                    type="button"
                    onClick={() => setEditing({ platform: item.name, picked: true })}
                    aria-label={`${t.connect} ${platformName(item.name)}`}
                    className="group flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border border-line bg-paper-raised px-3.5 py-2 text-start transition-[border-color,background-color,scale] duration-150 hover:border-primary/40 hover:bg-primary-soft/40 focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
                  >
                    <PlatformIcon platform={item.name} className="size-4.5" />
                    <span className="min-w-0 flex-1 text-sm leading-5 font-medium text-ink">
                      <bdi>{platformName(item.name)}</bdi>
                    </span>
                    <span className="shrink-0 text-[13px] font-semibold text-primary">{t.connect}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <DataTable columns={columns} rows={pixels} rowKey={(p) => p.id} minWidth="44rem" />
          )}
        </DataState>
      </div>

      {editing && data && (
        <PixelDialog
          key={"id" in editing ? editing.id : `new-${editing.platform}-${round}`}
          t={t}
          pixel={"id" in editing ? editing : null}
          startPlatform={"id" in editing ? undefined : editing.platform}
          platformPicked={"id" in editing || editing.picked}
          platforms={data.platforms}
          onClose={() => setEditing(null)}
          onSaved={async (created, another) => {
            // A store often runs several pixels on one platform (one per ad account): "Save and add another"
            // keeps the form open on the same platform for the next one.
            if (another) {
              setEditing({ platform: another, picked: "picked" in editing && editing.picked });
              setRound((n) => n + 1);
            } else setEditing(null);
            toast.success(another ? t.createdAnother : created ? t.created : t.updated);
            await refresh({ silent: true });
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t.deleteTitle}
        description={deleting ? fmt(t.deleteBody, { name: platformName(deleting.platform), id: deleting.pixelId }) : undefined}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        busyLabel={t.deleting}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await trackingPixelsDelete(apiClient, workspaceId, deleting.id);
          setDeleting(null);
          toast.success(t.deleted);
          await refresh({ silent: true });
        }}
      />
    </Card>
  );
}

function PixelDialog({
  t,
  pixel,
  startPlatform,
  platformPicked,
  platforms,
  onClose,
  onSaved,
}: {
  t: T;
  pixel: TrackingPixelDto | null;
  /** The platform a new pixel's form opens on. */
  startPlatform?: TrackingPixelPlatform;
  /** The platform is settled (pressed on the page, or the pixel is saved): the title names it and the form doesn't ask. */
  platformPicked: boolean;
  platforms: TrackingPixelPlatformInfo[];
  onClose: () => void;
  /** another: the platform to open a fresh form on, after "Save and add another". */
  onSaved: (created: boolean, another?: TrackingPixelPlatform) => Promise<void>;
}) {
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const [form, setForm] = useState<FormState>(() => (pixel ? formOf(pixel) : { ...emptyForm(), platform: startPlatform ?? "meta" }));
  const [saving, setSaving] = useState(false);
  // An empty ID is said only once Save is pressed: the greyed example in the box looks like a typed ID,
  // so a Save that just stayed disabled left the merchant with nothing to go on.
  const [tried, setTried] = useState(false);
  const another = useRef(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const meta = PLATFORM_META[form.platform];
  const info = platforms.find((p) => p.name === form.platform);
  const id = form.pixelId.trim();
  const idBad = id !== "" && !meta.pattern.test(id);
  // GA4's server API only takes a G- id; an Ads id has a conversion label instead.
  const isAdsId = form.platform === "google" && /^AW-/i.test(id);
  const capiPossible = Boolean(info?.capi) && !(form.platform === "google" && id !== "" && !/^G-/i.test(id));
  const tokenSaved = Boolean(pixel?.capiTokenSet);
  const tokenMissing = form.capiEnabled && capiPossible && !tokenSaved && form.capiToken.trim() === "";
  const scopeMissing = form.scopeType !== "all" && form.scopeIds.length === 0;
  // X, Reddit and Microsoft Ads: X's token is four keys joined, and its event IDs have one shape.
  const idField = useAdPlatformIdField(form.platform);
  const xTokenBad = form.platform === "x" && form.capiEnabled && capiPossible && form.capiToken !== "" && !X_CAPI_TOKEN.test(form.capiToken);
  const adPlatformBad = xTokenBad || (form.platform === "x" && xEventIdProblems(form.xEventIds).length > 0);
  const pinterest = form.platform === "pinterest";
  const adAccount = form.adAccountId.trim();
  // Checked here before saving; the server's own refusal (config.adAccountId) shows the same words.
  const adAccountBad: "missing" | "invalid" | null = !pinterest
    ? null
    : adAccount !== "" && !PINTEREST_AD_ACCOUNT_ID.test(adAccount)
      ? "invalid"
      : form.capiEnabled && capiPossible && adAccount === ""
        ? "missing"
        : null;
  const adAccountProblem = adAccountBad ?? (fieldErrors["config.adAccountId"] ? "missing" : null);
  // The extra platforms are offered only while their switch is on; a pixel already on one keeps its own.
  const offered = platforms.filter((item) => AD_PIXELS_ENABLED || !isExtraPlatform(item.name) || item.name === form.platform);

  // The scope lists load only when that scope is picked.
  const funnels = useAsync(
    async () => (form.scopeType === "funnels" ? (await funnelsList(apiClient, workspaceId)).map((f) => ({ id: f.id, name: f.name })) : []),
    [workspaceId, form.scopeType === "funnels"]
  );
  const products = useAsync(
    async () =>
      form.scopeType === "products"
        ? (await apiClient.listProducts(workspaceId, { limit: 100 })).products.map((p) => ({ id: p.id, name: p.name }))
        : [],
    [workspaceId, form.scopeType === "products"]
  );
  const options = form.scopeType === "funnels" ? funnels : form.scopeType === "products" ? products : null;

  const scopeIdSet = useMemo(() => new Set(form.scopeIds), [form.scopeIds]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (id === "" || idBad || tokenMissing || scopeMissing || adAccountBad || adPlatformBad) return;
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    // X's four keys are only sent whole: a half-typed set left behind a switched-off section is dropped.
    const token = form.platform === "x" && !X_CAPI_TOKEN.test(form.capiToken) ? "" : form.capiToken.trim();
    const shared = {
      pixelId: id,
      label: form.label.trim() || null,
      capiEnabled: form.capiEnabled && capiPossible,
      testEventCode: info?.testEventCode ? form.testEventCode.trim() || null : undefined,
      scope: { type: form.scopeType, ids: form.scopeType === "all" ? [] : form.scopeIds },
      config:
        form.platform === "google"
          ? { adsConversionLabel: isAdsId ? form.adsConversionLabel.trim() || null : null }
          : pinterest
            ? pinterestPixelConfig(form.adAccountId)
            : form.platform === "x"
              ? xPixelConfig(form.xEventIds)
              : undefined,
      ...(token ? { capiToken: token } : {}),
    };
    try {
      if (pixel) await trackingPixelsUpdate(apiClient, workspaceId, pixel.id, shared);
      else await trackingPixelsCreate(apiClient, workspaceId, { platform: form.platform, ...shared });
      await onSaved(!pixel, !pixel && another.current ? form.platform : undefined);
    } catch (err) {
      const fields = getFieldErrors(err);
      setFieldErrors(fields);
      setFormError(Object.keys(fields).length ? null : errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={platformPicked ? fmt(pixel ? t.editTitle : t.connectTitle, { name: platformName(form.platform) }) : t.addTitle}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t.cancel}
          </Button>
          {!pixel && (
            // Not a submit button: Enter presses a form's first one, and Enter means Save.
            <Button
              type="button"
              form="tracking-pixel-form"
              variant="outline"
              disabled={saving}
              onClick={(e) => {
                another.current = true;
                e.currentTarget.form?.requestSubmit();
              }}
            >
              {t.saveAnother}
            </Button>
          )}
          <Button
            type="submit"
            form="tracking-pixel-form"
            onClick={() => (another.current = false)}
            disabled={saving || idBad || tokenMissing || scopeMissing || Boolean(adAccountBad) || adPlatformBad}
          >
            {saving ? t.saving : t.save}
          </Button>
        </>
      }
    >
      <form id="tracking-pixel-form" onSubmit={submit} noValidate className="space-y-4">
        {formError && <Alert variant="danger">{formError}</Alert>}

        {!platformPicked && (
          <Field label={t.platform}>
            {({ id: fieldId }) => (
              <IconSelect
                id={fieldId}
                label={t.platform}
                value={form.platform}
                options={offered.map((p) => ({
                  value: p.name,
                  label: platformName(p.name),
                  icon: <PlatformIcon platform={p.name} />,
                }))}
                onChange={(platform) => setForm((prev) => ({ ...prev, platform, capiEnabled: false }))}
              />
            )}
          </Field>
        )}

        <TextField
          label={t.pixelId}
          dir="ltr"
          required
          autoComplete="off"
          value={form.pixelId}
          placeholder={fmt(t.idExample, { id: meta.example })}
          hint={idField?.hint}
          onChange={(e) => set("pixelId", e.target.value)}
          error={idBad ? t.invalid : tried && id === "" ? t.idRequired : fieldErrors.pixelId}
        />

        <TextField label={t.label} value={form.label} maxLength={120} hint={t.labelHint} onChange={(e) => set("label", e.target.value)} />

        {form.platform === "x" && (
          <XEventIdsField pixelId={id} value={form.xEventIds} onChange={(next) => set("xEventIds", next)} serverErrors={fieldErrors} />
        )}

        {isAdsId && (
          <TextField
            label={t.adsLabel}
            dir="ltr"
            autoComplete="off"
            value={form.adsConversionLabel}
            hint={t.adsLabelHint}
            onChange={(e) => set("adsConversionLabel", e.target.value)}
            error={fieldErrors.adsConversionLabel}
          />
        )}

        {capiPossible && pinterest && (
          <PinterestCapiFields
            enabled={form.capiEnabled}
            onEnabledChange={(next) => set("capiEnabled", next)}
            adAccountId={form.adAccountId}
            onAdAccountIdChange={(next) => {
              set("adAccountId", next);
              setFieldErrors((prev) => ({ ...prev, "config.adAccountId": "" }));
            }}
            adAccountProblem={adAccountProblem}
            token={form.capiToken}
            onTokenChange={(next) => set("capiToken", next)}
            tokenMissing={tokenMissing}
            tokenError={fieldErrors.capiToken}
            tokenMask={tokenSaved ? (pixel?.capiTokenMask ?? "••••") : null}
            testEventCode={form.testEventCode}
            onTestEventCodeChange={(next) => set("testEventCode", next)}
            warning={t.capiWarning}
            serverMode={info?.serverMode}
          />
        )}
        <BrowserOnlyPixelNote platform={form.platform} hasServerApi={Boolean(info?.capi)} />
        {capiPossible && isServerAdPlatform(form.platform) && (
          <AdPlatformCapiFields
            key={form.platform}
            platform={form.platform}
            serverMode={info?.serverMode}
            enabled={form.capiEnabled}
            onEnabledChange={(next) => set("capiEnabled", next)}
            token={form.capiToken}
            onTokenChange={(next) => {
              set("capiToken", next);
              setFieldErrors((prev) => ({ ...prev, capiToken: "" }));
            }}
            tokenProblem={tokenMissing ? "missing" : xTokenBad || fieldErrors.capiToken ? "invalid" : null}
            tokenMask={tokenSaved ? (pixel?.capiTokenMask ?? "••••") : null}
            testEventCode={form.testEventCode}
            onTestEventCodeChange={(next) => set("testEventCode", next)}
            warning={t.capiWarning}
          />
        )}
        {capiPossible && !pinterest && !isServerAdPlatform(form.platform) && (
          <div className="space-y-3 rounded-[0.5rem] border border-line p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className="mt-0.5 size-4 cursor-pointer accent-primary"
                checked={form.capiEnabled}
                onChange={(e) => set("capiEnabled", e.target.checked)}
              />
              <span className="text-sm font-medium text-ink">{t.capiEnabled}</span>
            </label>
            {form.capiEnabled && (
              <>
                <Alert>{t.capiWarning}</Alert>
                <TextField
                  label={t.capiToken}
                  dir="ltr"
                  type="password"
                  autoComplete="off"
                  value={form.capiToken}
                  onChange={(e) => set("capiToken", e.target.value)}
                  error={tokenMissing ? t.capiTokenRequired : fieldErrors.capiToken}
                  hint={
                    tokenSaved
                      ? fmt(t.capiTokenKeep, { mask: pixel?.capiTokenMask ?? "••••" })
                      : form.platform === "google"
                        ? t.capiTokenGa4
                        : undefined
                  }
                />
                {info?.testEventCode && (
                  <TextField
                    label={t.testCode}
                    dir="ltr"
                    autoComplete="off"
                    value={form.testEventCode}
                    hint={t.testCodeHint}
                    onChange={(e) => set("testEventCode", e.target.value)}
                  />
                )}
              </>
            )}
          </div>
        )}

        <Field label={t.scope} error={scopeMissing && options && !options.loading ? t.scopeRequired : fieldErrors.ids}>
          {({ id: fieldId }) => (
            <Select
              id={fieldId}
              value={form.scopeType}
              onChange={(e) => setForm((prev) => ({ ...prev, scopeType: e.target.value as TrackingPixelScopeType, scopeIds: [] }))}
            >
              <option value="all">{t.scopeAll}</option>
              <option value="funnels">{t.chooseFunnels}</option>
              <option value="products">{t.chooseProducts}</option>
            </Select>
          )}
        </Field>

        {options && (
          <DataState loading={options.loading} error={options.error} onRetry={() => void options.refresh()}>
            {(options.data ?? []).length === 0 ? (
              <p className="text-sm text-ink-soft">{t.scopeEmpty}</p>
            ) : (
              <ul className="max-h-48 space-y-1 overflow-y-auto rounded-[0.5rem] border border-line p-2">
                {(options.data ?? []).map((item) => (
                  <li key={item.id}>
                    <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm text-ink hover:bg-paper">
                      <input
                        type="checkbox"
                        className="size-4 cursor-pointer accent-primary"
                        checked={scopeIdSet.has(item.id)}
                        onChange={(e) =>
                          set("scopeIds", e.target.checked ? [...form.scopeIds, item.id] : form.scopeIds.filter((x) => x !== item.id))
                        }
                      />
                      <span className="min-w-0 truncate">{item.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </DataState>
        )}
      </form>
    </Modal>
  );
}
