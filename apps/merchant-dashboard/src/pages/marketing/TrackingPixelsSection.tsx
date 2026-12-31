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
import { AdPlatformCapiFields, BrowserOnlyPixelNote, XEventIdsField, isServerAdPlatform } from "./AdPlatformPixelFields";
import { PinterestCapiFields } from "./PinterestCapiFields";
import { PlatformIcon } from "./PlatformIcon";
import { isExtraPlatform, platformName } from "./pixelPlatforms";
import { PixelRowsField } from "./PixelRowsField";
import { MAX_ROWS, isAdsId, newRow, rowProblem, takesServerEvents, type PixelRow } from "./pixelRows";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { IconDelete, IconEdit, IconPlus, IconSend, IconTarget } from "@/components/icons";
import { Alert, Button, Card } from "@store-builder/ui";
import {
  funnelsList,
  trackingPixelsCreate,
  trackingPixelsCreateMany,
  trackingPixelsDelete,
  trackingPixelsList,
  trackingPixelsSendTest,
  trackingPixelsUpdate,
  type TrackingPixelDto,
  type TrackingPixelPlatform,
  type TrackingPixelPlatformInfo,
  type TrackingPixelScopeType,
} from "@store-builder/api-client";
import { listAllProducts } from "@/lib/allProducts";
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
import { FilterTabs } from "@/components/FilterTabs";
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
    colPlatform: "Pixel",
    filter: "Filter pixels by platform",
    all: "All",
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
    setEach: "Save the pixels, then press Edit on each one to set its server events.",
    capiEnabled: "Also send orders from the server (Conversions API)",
    capiToken: "Access token",
    capiTokenKeep: "A token is saved ({mask}). Leave empty to keep it.",
    capiTokenGa4: "For GA4 this is the Measurement Protocol API secret.",
    capiTokenRequired: "Paste the token to turn server events on.",
    testCode: "Test event code",
    testCodeHint: "Optional. While set, server events show up under Test events instead of counting as real ones.",
    scope: "Applies to",
    chooseFunnels: "Choose funnels",
    chooseProducts: "Choose products",
    scopeEmpty: "Nothing to choose from yet.",
    scopeRequired: "Choose at least one.",
    save: "Save",
    saving: "Saving…",
    cancel: "Cancel",
    created: "Pixel added. It is live on your store now.",
    createdMany: "Pixels added: {n}. They are live on your store now.",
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
    colPlatform: "البيكسل",
    filter: "تصفية البيكسلات حسب المنصة",
    all: "الكل",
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
    setEach: "احفظ البيكسلات، ثم اضغط «تعديل» على كل واحد لضبط أحداث السيرفر الخاصة به.",
    capiEnabled: "إرسال الطلبات من السيرفر أيضًا (Conversions API)",
    capiToken: "رمز الوصول (Access token)",
    capiTokenKeep: "يوجد رمز محفوظ ({mask}). اتركه فارغًا للإبقاء عليه.",
    capiTokenGa4: "في GA4 هذا هو المفتاح السري (API secret) الخاص بـ Measurement Protocol.",
    capiTokenRequired: "الصق الرمز لتفعيل أحداث السيرفر.",
    testCode: "كود الأحداث التجريبية",
    testCodeHint: "اختياري. طالما هو موجود تظهر أحداث السيرفر في Test events ولا تُحسب كأحداث حقيقية.",
    scope: "يعمل على",
    chooseFunnels: "اختر القموع",
    chooseProducts: "اختر المنتجات",
    scopeEmpty: "لا يوجد ما تختار منه بعد.",
    scopeRequired: "اختر واحدًا على الأقل.",
    save: "حفظ",
    saving: "جارٍ الحفظ…",
    cancel: "إلغاء",
    created: "تمت إضافة البيكسل وهو يعمل على متجرك الآن.",
    createdMany: "عدد البيكسلات المضافة: {n}، وهي تعمل على متجرك الآن.",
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
  /** The pixels being added, each with its name and ID; one when a saved pixel is edited. */
  rows: PixelRow[];
  capiEnabled: boolean;
  capiToken: string;
  testEventCode: string;
  /** Pinterest's Conversions API needs the ad account (config.adAccountId). */
  adAccountId: string;
  /** X's event ID per standard event (config.eventIds). */
  xEventIds: Record<XPixelEvent, string>;
  scopeType: TrackingPixelScopeType;
  scopeIds: string[];
}

const emptyForm = (): FormState => ({
  platform: "meta",
  rows: [newRow()],
  capiEnabled: false,
  capiToken: "",
  testEventCode: "",
  adAccountId: "",
  xEventIds: xEventIdsOf(null),
  scopeType: "all",
  scopeIds: [],
});

const formOf = (p: TrackingPixelDto): FormState => ({
  platform: p.platform,
  rows: [newRow({ pixelId: p.pixelId, label: p.label ?? "", adsConversionLabel: p.config.adsConversionLabel ?? "" })],
  capiEnabled: p.capiEnabled,
  capiToken: "",
  testEventCode: p.testEventCode ?? "",
  adAccountId: pinterestAdAccountIdOf(p),
  xEventIds: xEventIdsOf(p),
  scopeType: p.scope.type,
  scopeIds: p.scope.ids,
});

/** From this many pixels the table has a filter by platform. */
const FILTER_FROM = 6;

/** Marketing → Tracking tools: the store's pixels and tags. */
export function TrackingPixelsSection({
  onEventsChanged,
  onCount,
  onChanged,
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
  /** A pixel was saved, switched on or off, or deleted. */
  onChanged?: () => void;
} = {}) {
  const t = useT(STRINGS);
  const toast = useToast();
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const { data, error, loading, refresh } = useAsync(() => trackingPixelsList(apiClient, workspaceId), [workspaceId]);
  // A pixel to edit, or a new one: "picked" when its platform was pressed on the page, so the form doesn't ask again.
  const [editing, setEditing] = useState<TrackingPixelDto | { platform: TrackingPixelPlatform; picked: boolean } | null>(null);
  const pixels = (data?.pixels ?? []).filter((p) => !platform || p.platform === platform);
  const count = data ? pixels.length : undefined;
  const serverCount = pixels.filter((p) => p.capiEnabled && p.capiSupported).length;
  useEffect(() => {
    if (count !== undefined) onCount?.(count, serverCount);
  }, [count, serverCount, onCount]);
  const [deleting, setDeleting] = useState<TrackingPixelDto | null>(null);

  // One platform's pixels stand together, in the order the platforms are offered.
  const order = (data?.platforms ?? []).map((item) => item.name);
  const used = order.filter((name) => pixels.some((p) => p.platform === name));
  const [chosen, setChosen] = useState<TrackingPixelPlatform | "all">("all");
  const filtered = used.length > 1 && pixels.length >= FILTER_FROM;
  // A filter whose last pixel was deleted shows them all again.
  const shown = filtered && chosen !== "all" && used.includes(chosen) ? chosen : null;
  const rows = pixels.filter((p) => !shown || p.platform === shown).sort((a, b) => order.indexOf(a.platform) - order.indexOf(b.platform));

  async function toggleActive(pixel: TrackingPixelDto) {
    try {
      await trackingPixelsUpdate(apiClient, workspaceId, pixel.id, { isActive: !pixel.isActive });
      onChanged?.();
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
        <div className="flex items-center gap-2.5">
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
            {p.label && <div className="text-sm font-medium break-words text-ink">{p.label}</div>}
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
                <IconTarget className="size-4 text-primary" aria-hidden />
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
            <>
              {filtered && (
                <FilterTabs
                  className="mb-3"
                  label={t.filter}
                  value={shown ?? "all"}
                  onChange={setChosen}
                  tabs={[
                    { value: "all", label: `${t.all} (${pixels.length})` },
                    ...used.map((name) => ({ value: name, label: `${platformName(name)} (${pixels.filter((p) => p.platform === name).length})` })),
                  ]}
                />
              )}
              <DataTable columns={columns} rows={rows} rowKey={(p) => p.id} minWidth="44rem" />
            </>
          )}
        </DataState>
      </div>

      {editing && data && (
        <PixelDialog
          key={"id" in editing ? editing.id : `new-${editing.platform}`}
          t={t}
          pixel={"id" in editing ? editing : null}
          startPlatform={"id" in editing ? undefined : editing.platform}
          platformPicked={"id" in editing || editing.picked}
          platforms={data.platforms}
          existing={data.pixels}
          room={data.limit - data.pixels.length}
          onClose={() => setEditing(null)}
          onSaved={async (created) => {
            setEditing(null);
            toast.success(created > 1 ? fmt(t.createdMany, { n: created }) : created ? t.created : t.updated);
            onChanged?.();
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
          onChanged?.();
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
  existing,
  room,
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
  /** The store's pixels: an ID already on one is not added again. */
  existing: TrackingPixelDto[];
  /** How many more the store may have. */
  room: number;
  onClose: () => void;
  /** created: how many pixels were added, 0 for a change to a saved one. */
  onSaved: (created: number) => Promise<void>;
}) {
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const [form, setForm] = useState<FormState>(() => (pixel ? formOf(pixel) : { ...emptyForm(), platform: startPlatform ?? "meta" }));
  const [saving, setSaving] = useState(false);
  // An empty ID is said only once Save is pressed: the greyed example in the box looks like a typed ID,
  // so a Save that just stayed disabled left the merchant with nothing to go on.
  const [tried, setTried] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const info = platforms.find((p) => p.name === form.platform);
  const id = form.rows[0].pixelId.trim();
  const several = form.rows.length > 1;
  // Clarity is one project per page: a second pixel of it would not be loaded.
  const max = pixel || form.platform === "clarity" ? 1 : Math.min(MAX_ROWS, Math.max(room, 1));
  const taken = useMemo(
    () => new Set(existing.filter((p) => p.platform === form.platform && p.id !== pixel?.id).map((p) => p.pixelId)),
    [existing, form.platform, pixel?.id]
  );
  const idMissing = form.rows.some((row) => row.pixelId.trim() === "");
  const idBad = form.rows.some((_, index) => rowProblem(form.platform, form.rows, index, taken));
  // The extra platforms' server events need more than a token (an ad account, event IDs): with several pixels they are set on each after.
  const setEach = several && isExtraPlatform(form.platform);
  const capiPossible = Boolean(info?.capi) && !setEach && form.rows.some((row) => takesServerEvents(form.platform, row.pixelId));
  const tokenOf = (row: PixelRow) => row.capiToken.trim() || form.capiToken.trim();
  const tokenSaved = Boolean(pixel?.capiTokenSet);
  const tokenMissing = form.capiEnabled && capiPossible && !tokenSaved && form.rows.some((row) => takesServerEvents(form.platform, row.pixelId) && tokenOf(row) === "");
  const scopeMissing = form.scopeType !== "all" && form.scopeIds.length === 0;
  // X, Reddit and Microsoft Ads: X's token is four keys joined, and its event IDs have one shape.
  const xTokenBad = form.platform === "x" && form.capiEnabled && capiPossible && form.capiToken !== "" && !X_CAPI_TOKEN.test(form.capiToken);
  const adPlatformBad = xTokenBad || (form.platform === "x" && !several && xEventIdProblems(form.xEventIds).length > 0);
  const pinterest = form.platform === "pinterest";
  const adAccount = form.adAccountId.trim();
  // Checked here before saving; the server's own refusal (config.adAccountId) shows the same words.
  const adAccountBad: "missing" | "invalid" | null = !pinterest || several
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
        ? (await listAllProducts(workspaceId)).products.map((p) => ({ id: p.id, name: p.name }))
        : [],
    [workspaceId, form.scopeType === "products"]
  );
  const options = form.scopeType === "funnels" ? funnels : form.scopeType === "products" ? products : null;

  const scopeIdSet = useMemo(() => new Set(form.scopeIds), [form.scopeIds]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (idMissing || idBad || tokenMissing || scopeMissing || adAccountBad || adPlatformBad) return;
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    const payloads = form.rows.map((row) => {
      const server = capiPossible && takesServerEvents(form.platform, row.pixelId);
      // X's four keys are only sent whole: a half-typed set left behind a switched-off section is dropped.
      const token = setEach || (form.platform === "x" && !X_CAPI_TOKEN.test(form.capiToken)) ? "" : tokenOf(row);
      return {
        pixelId: row.pixelId.trim(),
        label: row.label.trim() || null,
        capiEnabled: form.capiEnabled && server,
        // A test code is one pixel's own.
        testEventCode: info?.testEventCode ? (several ? null : form.testEventCode.trim() || null) : undefined,
        scope: { type: form.scopeType, ids: form.scopeType === "all" ? [] : form.scopeIds },
        config:
          form.platform === "google"
            ? { adsConversionLabel: isAdsId(form.platform, row.pixelId) ? row.adsConversionLabel.trim() || null : null }
            : pinterest && !several
              ? pinterestPixelConfig(form.adAccountId)
              : form.platform === "x" && !several
                ? xPixelConfig(form.xEventIds)
                : undefined,
        ...(token ? { capiToken: token } : {}),
      };
    });
    try {
      if (pixel) await trackingPixelsUpdate(apiClient, workspaceId, pixel.id, payloads[0]);
      else if (several) await trackingPixelsCreateMany(apiClient, workspaceId, payloads.map((payload) => ({ platform: form.platform, ...payload })));
      else await trackingPixelsCreate(apiClient, workspaceId, { platform: form.platform, ...payloads[0] });
      await onSaved(pixel ? 0 : payloads.length);
    } catch (err) {
      const fields = getFieldErrors(err);
      // The first pixel's fields are the form's own: "pixels.0.capiToken" is said under its token.
      for (const [field, message] of Object.entries(fields)) if (field.startsWith("pixels.0.")) fields[field.slice("pixels.0.".length)] = message;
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
          <Button
            type="submit"
            form="tracking-pixel-form"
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
                onChange={(platform) => setForm((prev) => ({ ...prev, platform, capiEnabled: false, rows: platform === "clarity" ? prev.rows.slice(0, 1) : prev.rows }))}
              />
            )}
          </Field>
        )}

        <PixelRowsField
          platform={form.platform}
          rows={form.rows}
          onChange={(rows) => {
            set("rows", rows);
            // A refusal is said by the row's place: once the rows change it may be another's.
            setFieldErrors({});
          }}
          max={max}
          taken={taken}
          tried={tried}
          tokens={form.capiEnabled && capiPossible}
          errors={fieldErrors}
        />
        {setEach && info?.capi && <p className="text-sm text-ink-soft">{t.setEach}</p>}

        {form.platform === "x" && !several && (
          <XEventIdsField pixelId={id} value={form.xEventIds} onChange={(next) => set("xEventIds", next)} serverErrors={fieldErrors} />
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
                {info?.testEventCode && !several && (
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
