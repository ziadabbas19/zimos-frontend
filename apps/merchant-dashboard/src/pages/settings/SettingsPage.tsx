import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { IconButton } from "@/components/IconButton";
import { IconDelete, IconImage, type IconComponent } from "@/components/icons";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Button, Label, cn } from "@store-builder/ui";
import type {
  InviteMemberPayload,
  WorkspaceInvite,
  WorkspaceMember,
  WorkspaceRole,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/lib/useAsync";
import { useSaveThemeSettings } from "@/lib/themeSettingsSave";
import { getFieldErrors } from "@/lib/errors";
import { useErrorMessage } from "@/lib/errorMessages";
import { ACCEPTED_IMAGE_ACCEPT, compressImageIfNeeded, validateImageFile } from "@/lib/media";
import { ColorField } from "@/components/ColorField";
import {
  DEFAULT_PRIMARY,
  DEFAULT_SECONDARY,
  normalizeHex,
  readThemeColor,
} from "@/lib/brandColors";
import { SettingsLayout, SettingsPane, type SettingsSectionDef, type SettingsTone } from "@/components/settings";
import { UnsavedGuardProvider, useReportDirty, useUnsavedGuard } from "@/lib/useUnsavedGuard";
import { storeHost } from "@/lib/storeAddress";
import { DataState, PageLoader } from "@/components/DataState";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { TextField, Field } from "@/components/Field";
import { Select } from "@/components/Select";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { fmt, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { roleName } from "@/lib/roleName";
import { HelpMark } from "@/components/HelpMark";
import { FontsSection } from "./FontsSection";
import { AppsLink } from "@/components/AppsLink";
import { APPS_ENABLED, STORE_REPORTS_ENABLED } from "@/lib/features";
import { JOINED_SECTIONS, MOVED_SECTIONS, SETTINGS_SECTIONS, SETTINGS_SECTION_STRINGS, isSettingsSectionShown, type SettingsSectionId } from "./settingsSections";
import { TABLE_HEAD } from "@/components/tableHead";
import { lazyWindow, useWarmWindow } from "@/lib/lazyWindow";

// Every section but the first and the team is a file of its own, fetched when it is opened or once the
// page is up and the browser idle: settings opens with the one section on screen, not with all of them.
const WhatsappSection = lazyWindow(() => import("./WhatsappSection").then((m) => m.WhatsappSection));
const AppearanceSection = lazyWindow(() => import("./AppearanceSection").then((m) => m.AppearanceSection));
const AccountSettingsSection = lazyWindow(() => import("./AccountSettingsSection").then((m) => m.AccountSettingsSection));
const DevelopersSection = lazyWindow(() => import("./DevelopersSection").then((m) => m.DevelopersSection));
const NotificationPreferencesSection = lazyWindow(() => import("./NotificationPreferencesSection").then((m) => m.NotificationPreferencesSection));
const PushDeviceSection = lazyWindow(() => import("./PushDeviceSection").then((m) => m.PushDeviceSection));
const OrderEmailsSection = lazyWindow(() => import("./OrderEmailsSection").then((m) => m.OrderEmailsSection));
const WhatsAppMessageSection = lazyWindow(() => import("./WhatsAppMessageSection").then((m) => m.WhatsAppMessageSection));
const AccountSection = lazyWindow(() => import("./AccountSection").then((m) => m.AccountSection));
const SecuritySection = lazyWindow(() => import("./SecuritySection").then((m) => m.SecuritySection));
const SummaryReportsSection = lazyWindow(() => import("./SummaryReportsSection").then((m) => m.SummaryReportsSection));
const HolidayModeSection = lazyWindow(() => import("./HolidayModeSection").then((m) => m.HolidayModeSection));

const STRINGS = {
  en: {
    ...SETTINGS_SECTION_STRINGS.en,
    pageTitle: "Settings",
    searchPlaceholder: "Search settings…",
    inApps: "WhatsApp, emails and connections",
    storeCardRole: "You are signed in to this store",
  },
  ar: {
    ...SETTINGS_SECTION_STRINGS.ar,
    pageTitle: "الإعدادات",
    searchPlaceholder: "ابحث في الإعدادات…",
    inApps: "واتساب والبريد والربط",
    storeCardRole: "أنت الآن في هذا المتجر",
  },
} satisfies Messages;

type T = Record<keyof (typeof STRINGS)["en"], string>;

/**
 * Every section of the page, in the order of the list (settingsSections.ts:
 * the dashboard's search reads the same list). The id is what `?tab=`
 * carries. The sections are the ones this page always had; the list only says
 * where each one is.
 */
const SECTIONS = SETTINGS_SECTIONS;

type SectionId = SettingsSectionId;

const SECTION_IDS: ReadonlySet<string> = new Set(SECTIONS.map((section) => section.id));

function isSectionId(value: string | null): value is SectionId {
  return value !== null && SECTION_IDS.has(value);
}

/** Links written before the page had a list (#whatsapp, #notifications…) still land on the right section. */
const HASH_SECTION: Record<string, SectionId> = {
  whatsapp: "whatsapp",
  notifications: "notifications",
  "summary-reports": "notifications",
  "order-emails": "order-emails",
};

/** A block inside a section that a link may point at: brought into view once the section is drawn. */
const SCROLL_ANCHORS: ReadonlySet<string> = new Set(["summary-reports", "store-fonts", "security"]);

/** Tailwind's `lg`, where SettingsLayout puts the list and the pane side by side. */
const DESKTOP = "(min-width: 64rem)";

/**
 * The section in the URL, and the way to change it.
 *
 * `?tab=<section id>`; an old `#anchor` is read as the section it means and
 * the URL is rewritten to say so. `null` = none chosen: a phone shows the
 * list, a desktop the first section.
 *
 * On a phone, going from the list into a section adds a history entry, so the
 * browser's Back returns to the list; the back row of the pane goes back to
 * that same entry. Everywhere else the URL is replaced — switching sections
 * does not pile up history.
 */
function useSettingsUrl(): { current: SectionId | null; select: (id: string | null) => void } {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const raw = params.get("tab");
  const hash = location.hash.replace("#", "");
  const current: SectionId | null = isSectionId(raw) ? raw : (JOINED_SECTIONS[raw ?? ""]?.section ?? HASH_SECTION[hash] ?? null);

  // The block a link pointed at inside its section, kept past the rewrite of the URL below.
  const anchor = useRef<string | null>(null);

  // An old link: say the section in the URL the way the page writes it now (the other params stay).
  useEffect(() => {
    if (current === null || raw === current) return;
    const point = JOINED_SECTIONS[raw ?? ""]?.anchor ?? hash;
    if (SCROLL_ANCHORS.has(point)) anchor.current = point;
    const next = new URLSearchParams(location.search);
    next.set("tab", current);
    navigate({ search: `?${next.toString()}`, hash: "" }, { replace: true, state: location.state });
  }, [current, raw, hash, location.search, location.state, navigate]);

  useEffect(() => {
    if (anchor.current === null && SCROLL_ANCHORS.has(hash)) anchor.current = hash;
    const id = anchor.current;
    // Not before the URL is rewritten: that is a navigation too, and it puts the page back at its top.
    if (!id || raw !== current) return;
    // Once the section is drawn (the layout scrolls to the top on a switch first).
    // A block that reads something first (the fonts) comes later than that, so it is looked for a few seconds.
    let tries = 0;
    const timer = window.setInterval(() => {
      const block = document.getElementById(id);
      tries += 1;
      if (!block && tries < 20) return;
      window.clearInterval(timer);
      anchor.current = null;
      block?.scrollIntoView({ block: "start", behavior: "instant" });
    }, 250);
    return () => window.clearInterval(timer);
  }, [current, raw, hash]);

  const fromList = (location.state as { settingsFromList?: boolean } | null)?.settingsFromList === true;

  const select = useCallback(
    (id: string | null) => {
      const phone = !window.matchMedia(DESKTOP).matches;
      const next = new URLSearchParams(window.location.search);
      if (id === null) {
        // Back to the list: the entry it was opened from, when there is one.
        if (phone && fromList) {
          navigate(-1);
          return;
        }
        next.delete("tab");
        const search = next.toString();
        navigate({ search: search ? `?${search}` : "", hash: "" }, { replace: true });
        return;
      }
      next.set("tab", id);
      const push = phone && current === null;
      navigate(
        { search: `?${next.toString()}`, hash: "" },
        push ? { state: { settingsFromList: true } } : { replace: true, state: fromList ? { settingsFromList: true } : null }
      );
    },
    [current, fromList, navigate]
  );

  return { current, select };
}

export function SettingsPage() {
  const [params] = useSearchParams();
  const { hash } = useLocation();
  // Fawaterak's return links (?payment=…&workspace=…&result=…) were made
  // for this page; the payment is now shown in Subscription, with the same query.
  if (params.get("payment")) return <Navigate to={`/subscription?${params.toString()}`} replace />;

  // A link to a section that is on another page now.
  const moved = MOVED_SECTIONS[params.get("tab") ?? hash.replace("#", "")];
  if (moved) return <Navigate to={moved} replace />;

  return (
    <UnsavedGuardProvider>
      <SettingsScreen />
    </UnsavedGuardProvider>
  );
}

function SettingsScreen() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const { confirmLeave } = useUnsavedGuard();
  const { current, select } = useSettingsUrl();
  useWarmWindow(AppearanceSection, AccountSettingsSection, NotificationPreferencesSection, PushDeviceSection, AccountSection, SecuritySection, HolidayModeSection, ...(APPS_ENABLED ? [] : [WhatsappSection, WhatsAppMessageSection, OrderEmailsSection, DevelopersSection]), ...(STORE_REPORTS_ENABLED ? [SummaryReportsSection] : []));

  // A section whose switch is off is not listed (and not drawn).
  const hidden = useMemo(() => new Set<SectionId>(SECTIONS.filter((section) => !isSettingsSectionShown(section)).map((section) => section.id)), []);

  const sections = useMemo<SettingsSectionDef[]>(
    () =>
      SECTIONS.filter((section) => !hidden.has(section.id)).map((section) => ({
        id: section.id,
        label: t[`s_${section.key}`],
        description: t[`d_${section.key}`],
        icon: section.icon,
        tone: section.tone,
        group: t[`g_${section.group}`],
        keywords: [...section.words],
      })),
    [hidden, t]
  );

  // A desktop with nothing chosen shows the first section (the layout asks for it in the URL too).
  // A link to a section that is not listed for this build lands on the first one as well.
  const shownId: SectionId = current !== null && !hidden.has(current) ? current : "identity";
  const shown = SECTIONS.find((section) => section.id === shownId) ?? SECTIONS[0];

  return (
    <SettingsLayout
      title={t.pageTitle}
      sections={sections}
      current={current !== null && hidden.has(current) ? "identity" : current}
      onSelect={select}
      canLeave={confirmLeave}
      searchPlaceholder={t.searchPlaceholder}
      searchScope="settings"
      listFooter={APPS_ENABLED && <AppsLink to="/apps" label={t.inApps} />}
      listHeader={
        <>
          {/* From lg the side menu names the store, right beside this list; shipping is a tab over the page. */}
          <div className="lg:hidden">
            <StoreCard t={t} />
          </div>
        </>
      }
    >
      {/* A store switch, like a section switch, starts the section afresh. */}
      <SectionFrame key={`${shownId}-${workspaceId}`} id={shownId} title={t[`s_${shown.key}`]} description={t[`d_${shown.key}`]} icon={shown.icon} tone={shown.tone} />
    </SettingsLayout>
  );
}

/** Which store these settings belong to: its logo, its name, its address. Over the list. */
function StoreCard({ t }: { t: T }) {
  const { currentWorkspace } = useWorkspace();
  if (!currentWorkspace) return null;
  return (
    <div className="flex items-center gap-3 rounded-[1.25rem] bg-card px-4 py-3 shadow-[var(--shadow-card)] ring-1 ring-line lg:rounded-2xl lg:px-3 lg:py-2.5 lg:shadow-none">
      {currentWorkspace.logoUrl ? (
        <img src={currentWorkspace.logoUrl} alt="" className="size-11 shrink-0 rounded-xl bg-paper object-contain ring-1 ring-line lg:size-9" />
      ) : (
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-lg font-semibold text-primary lg:size-9 lg:text-base">
          {(currentWorkspace.name || "?").charAt(0).toUpperCase()}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] leading-5 font-semibold text-ink lg:text-sm">
          <span className="sr-only">{t.storeCardRole}: </span>
          <bdi>{currentWorkspace.name}</bdi>
        </p>
        {currentWorkspace.slug && (
          <p className="truncate text-[13px] leading-5 text-ink-soft lg:text-xs">
            <bdi dir="ltr">{storeHost(currentWorkspace.slug)}</bdi>
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * One section in the pane, under the header the list names it by (its icon
 * tile, its name, one line).
 */
function SectionFrame({ id, title, description, icon, tone }: { id: SectionId; title: string; description: string; icon: IconComponent; tone: SettingsTone }) {
  return (
    <SettingsPane title={title} description={description} icon={icon} tone={tone}>
      <Suspense fallback={<PageLoader />}>
        <SectionBody id={id} />
      </Suspense>
    </SettingsPane>
  );
}

/** The content of one section. Each loads and saves itself. */
function SectionBody({ id }: { id: SectionId }): ReactNode {
  switch (id) {
    case "identity":
      return (
        <>
          <WorkspaceProfileSection />
          {/* The store's Arabic and English fonts, its header's and its products'. */}
          <FontsSection />
        </>
      );
    case "account-settings":
      return <AccountSettingsSection />;
    // Pausing orders, or taking them and shipping later (lib/features).
    case "holiday":
      return <HolidayModeSection />;
    // The message the team confirms an order with, then the Cloud API connection behind the inbox and automations.
    case "whatsapp":
      return (
        <>
          <WhatsAppMessageSection />
          <WhatsappSection />
        </>
      );
    // The emails customers get about their orders.
    case "order-emails":
      return <OrderEmailsSection />;
    case "members":
      return <TeamSection />;
    case "profile":
      return (
        <>
          <AccountSection />
          <SecuritySection />
        </>
      );
    case "appearance":
      return <AppearanceSection />;
    case "notifications":
      return (
        <>
          {/* Device notifications for this browser and "My devices" (VITE_PUSH_ENABLED and the API's /me/push). */}
          <PushDeviceSection />
          <NotificationPreferencesSection />
          {/* A daily or weekly email of the store's numbers to chosen team members (lib/features). */}
          {STORE_REPORTS_ENABLED && <SummaryReportsSection />}
        </>
      );
    case "developers":
      return <DevelopersSection />;
  }
}

// ---------------------------------------------------------------------
// Workspace profile
// ---------------------------------------------------------------------

/** The note under the store logo: it is the storefront's browser tab icon too. */
const PROFILE_STRINGS = {
  en: {
    saved: "Store profile saved.",
    title: "Store profile",
    intro: "The name, logo, and tagline shown across your dashboard and storefront.",
    name: "Name",
    logo: "Logo",
    logoAlt: "Store logo",
    noLogo: "None",
    resizing: "Resizing…",
    uploading: "Uploading…",
    upload: "Upload logo",
    remove: "Remove",
    logoFiles: "PNG, JPEG, GIF or WEBP, up to 5MB.",
    tabIcon: "Also your store's browser tab icon: use a square image, at least 192×192.",
    tagline: "Tagline",
    taglineHint: "Optional. Shown under your store name.",
    colours: "Store colours",
    coloursIntro: "Used for your storefront header, buttons and links.",
    primary: "Primary",
    primaryHint: "Buttons, links and highlights.",
    secondary: "Secondary",
    secondaryHint: "Accents and badges.",
    preview: "Preview",
    addToCart: "Add to cart",
    sale: "Discount",
    viewDetails: "View details",
    saving: "Saving…",
    save: "Save",
  },
  ar: {
    saved: "تم حفظ بيانات المتجر.",
    title: "بيانات المتجر",
    intro: "الاسم والشعار والسطر التعريفي كما تظهر في لوحة التحكم ومتجرك.",
    name: "الاسم",
    logo: "الشعار",
    logoAlt: "شعار المتجر",
    noLogo: "لا يوجد",
    resizing: "جارٍ تصغير الصورة…",
    uploading: "جارٍ الرفع…",
    upload: "رفع الشعار",
    remove: "إزالة",
    logoFiles: "PNG أو JPEG أو GIF أو WEBP، حتى 5 ميجابايت.",
    tabIcon: "وهو أيضًا أيقونة متجرك في تبويب المتصفح: استخدم صورة مربعة لا تقل عن 192×192.",
    tagline: "السطر التعريفي",
    taglineHint: "اختياري. يظهر تحت اسم متجرك.",
    colours: "ألوان المتجر",
    coloursIntro: "تُستخدم في رأس متجرك وأزراره وروابطه.",
    primary: "الأساسي",
    primaryHint: "الأزرار والروابط والعناصر المميزة.",
    secondary: "الثانوي",
    secondaryHint: "اللمسات والشارات.",
    preview: "معاينة",
    addToCart: "أضف إلى السلة",
    sale: "خصم",
    viewDetails: "عرض التفاصيل",
    saving: "جارٍ الحفظ…",
    save: "حفظ",
  },
} satisfies Messages;

function WorkspaceProfileSection() {
  const t = useT(PROFILE_STRINGS);
  const describeError = useErrorMessage();
  const workspaceId = useWorkspaceId();
  const { currentWorkspace } = useWorkspace();
  const saveThemeSettings = useSaveThemeSettings();
  const toast = useToast();

  const [name, setName] = useState(currentWorkspace?.name ?? "");
  const [tagline, setTagline] = useState(currentWorkspace?.tagline ?? "");
  const [logoUrl, setLogoUrl] = useState<string | null>(currentWorkspace?.logoUrl ?? null);
  const [logoStage, setLogoStage] = useState<"preparing" | "uploading" | null>(null);
  const uploading = logoStage !== null;
  // What is saved, to compare with: a colour is only written once the
  // merchant changes it here, so saving the name or logo never pins the
  // platform default over a store theme's own accent.
  const [savedColors, setSavedColors] = useState(() => ({
    primary: readThemeColor(currentWorkspace?.themeSettings, "primaryColor", DEFAULT_PRIMARY),
    secondary: readThemeColor(currentWorkspace?.themeSettings, "secondaryColor", DEFAULT_SECONDARY),
  }));
  const [primaryColor, setPrimaryColor] = useState(savedColors.primary);
  const [secondaryColor, setSecondaryColor] = useState(savedColors.secondary);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const colorsValid = Boolean(normalizeHex(primaryColor) && normalizeHex(secondaryColor));
  // Leaving with an edit that is not saved asks first (lib/useUnsavedGuard).
  useReportDirty(
    !saving &&
      (name.trim() !== (currentWorkspace?.name ?? "") ||
        tagline.trim() !== (currentWorkspace?.tagline ?? "") ||
        logoUrl !== (currentWorkspace?.logoUrl ?? null) ||
        primaryColor.toUpperCase() !== savedColors.primary.toUpperCase() ||
        secondaryColor.toUpperCase() !== savedColors.secondary.toUpperCase())
  );

  async function onLogoFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // let the same file be picked again after a failure
    if (!file) return;
    setFormError(null);
    try {
      // Resize first if it is over the 5 MB cap, so a big logo export uploads
      // instead of being rejected.
      setLogoStage("preparing");
      const prepared = await compressImageIfNeeded(file);
      const problem = validateImageFile(prepared);
      if (problem) {
        setFormError(problem);
        return;
      }
      setLogoStage("uploading");
      const media = await apiClient.uploadMedia(workspaceId, prepared);
      setLogoUrl(media.url);
    } catch (err) {
      setFormError(describeError(err));
    } finally {
      setLogoStage(null);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setSaving(true);
    try {
      const primary = normalizeHex(primaryColor) ?? DEFAULT_PRIMARY;
      const secondary = normalizeHex(secondaryColor) ?? DEFAULT_SECONDARY;
      await saveThemeSettings((current) => {
        // Merge, never replace: themeSettings is a shared blob and may already
        // carry keys owned by other parts of the product.
        const themeSettings: Record<string, unknown> = { ...current };
        if (primary !== savedColors.primary) {
          themeSettings.primaryColor = primary;
          // The merchant's own colour now, no longer one a template carried over.
          delete themeSettings.primaryColorSource;
        }
        if (secondary !== savedColors.secondary) themeSettings.secondaryColor = secondary;
        return { name: name.trim(), tagline: tagline.trim() || null, logoUrl, themeSettings };
      });
      // The next save compares with these: a colour put back to what it was before is a change too.
      setSavedColors({ primary, secondary });
      toast.success(t.saved);
    } catch (err) {
      const fields = getFieldErrors(err);
      setFieldErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(describeError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-[var(--radius-card)] border border-line p-5">
      <div className="flex items-center gap-1.5">
        <h2 className="font-display text-base font-semibold text-ink">{t.title}</h2>
        <HelpMark>{t.intro}</HelpMark>
      </div>

      <form onSubmit={submit} className="mt-4 space-y-4">
        {formError && <Alert variant="danger">{formError}</Alert>}

        {/* Where there is room, who the store is and its colours stand side by side. */}
        <div className="grid gap-4 @4xl:grid-cols-2 @4xl:items-start @4xl:gap-6">
          <div className="space-y-4">
            <TextField
              label={t.name}
              data-search-anchor="store-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={fieldErrors.name}
            />

            <div className="space-y-1.5" data-search-anchor="store-logo">
              <div className="flex items-center gap-1.5">
                <Label>{t.logo}</Label>
                <HelpMark>
                  {t.logoFiles} {t.tabIcon}
                </HelpMark>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={t.logoAlt}
                    className="size-16 rounded-[0.5rem] border border-line bg-paper object-contain"
                  />
                ) : (
                  <div className="flex size-16 items-center justify-center rounded-[0.5rem] border border-dashed border-line text-xs text-ink-soft">
                    <IconImage className="size-5" aria-hidden />
                    <span className="sr-only">{t.noLogo}</span>
                  </div>
                )}
                <label
                  className={cn(
                    "inline-flex cursor-pointer items-center rounded-[0.5rem] border border-line bg-paper-raised px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper",
                    uploading && "pointer-events-none opacity-50"
                  )}
                >
                  {logoStage === "preparing" ? t.resizing : logoStage === "uploading" ? t.uploading : t.upload}
                  <input
                    type="file"
                    accept={ACCEPTED_IMAGE_ACCEPT}
                    className="hidden"
                    disabled={uploading}
                    onChange={onLogoFile}
                  />
                </label>
                {logoUrl && (
                  <IconButton icon={IconDelete} label={t.remove} onClick={() => setLogoUrl(null)} />
                )}
              </div>
            </div>

            <TextField
              label={t.tagline}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              error={fieldErrors.tagline}
              hint={t.taglineHint}
            />

          </div>

          <div className="space-y-4 rounded-[0.5rem] border border-line p-4" data-search-anchor="brand-colours">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-medium text-ink">{t.colours}</h3>
              <HelpMark>{t.coloursIntro}</HelpMark>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <ColorField
                label={t.primary}
                hint={t.primaryHint}
                value={primaryColor}
                onChange={setPrimaryColor}
              />
              <ColorField
                label={t.secondary}
                hint={t.secondaryHint}
                value={secondaryColor}
                onChange={setSecondaryColor}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t.preview}</Label>
              <div
                className="flex flex-wrap items-center gap-3 rounded-[0.5rem] border border-line p-3"
                style={{ backgroundColor: `${normalizeHex(primaryColor) ?? DEFAULT_PRIMARY}14` }}
              >
                <span
                  className="rounded-[0.5rem] px-3 py-1.5 text-sm font-medium text-white"
                  style={{ backgroundColor: normalizeHex(primaryColor) ?? DEFAULT_PRIMARY }}
                >
                  {t.addToCart}
                </span>
                <span
                  className="rounded-full px-2.5 py-1 text-xs font-medium text-white"
                  style={{ backgroundColor: normalizeHex(secondaryColor) ?? DEFAULT_SECONDARY }}
                >
                  {t.sale}
                </span>
                <span
                  className="text-sm font-medium"
                  style={{ color: normalizeHex(primaryColor) ?? DEFAULT_PRIMARY }}
                >
                  {t.viewDetails}
                </span>
              </div>
            </div>
          </div>

        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving || uploading || !name.trim() || !colorsValid}>
            {saving ? t.saving : t.save}
          </Button>
        </div>
      </form>
    </section>
  );
}

// ---------------------------------------------------------------------
// Team members
// ---------------------------------------------------------------------

const TEAM_STRINGS = {
  en: {
    roleUpdated: "Role updated.",
    resent: "Invite re-sent to {email}.",
    removed: "Member removed.",
    title: "Team members",
    intro: "People who can sign in to this store, and the role that sets what they can do.",
    invite: "Invite member",
    member: "Member",
    role: "Role",
    you: "(you)",
    roleFor: "Role for {email}",
    notSelf: "You can't remove yourself",
    remove: "Remove",
    pending: "Pending invites",
    invited: "Invited",
    email: "Email",
    resend: "Resend",
    inviteHint: "They'll get an email with a link to join this store.",
    removeTitle: "Remove {name}?",
    removeThis: "Remove this member?",
    removeBody: "They lose access to this store immediately. You can invite them again later.",
    removeMember: "Remove member",
    sent: "Invite sent to {email}.",
    cancel: "Cancel",
    sending: "Sending…",
    send: "Send invite",
  },
  ar: {
    roleUpdated: "تم تغيير الدور.",
    resent: "أُعيد إرسال الدعوة إلى {email}.",
    removed: "تمت إزالة العضو.",
    title: "أعضاء الفريق",
    intro: "من يمكنهم الدخول إلى هذا المتجر، ودور كل منهم الذي يحدد ما يستطيع فعله.",
    invite: "دعوة عضو",
    member: "العضو",
    role: "الدور",
    you: "(أنت)",
    roleFor: "دور {email}",
    notSelf: "لا يمكنك إزالة نفسك",
    remove: "إزالة",
    pending: "دعوات لم تُقبل بعد",
    invited: "مدعو",
    email: "البريد الإلكتروني",
    resend: "إعادة الإرسال",
    inviteHint: "ستصله رسالة بها رابط للانضمام إلى هذا المتجر.",
    removeTitle: "إزالة {name}؟",
    removeThis: "إزالة هذا العضو؟",
    removeBody: "يفقد الدخول إلى هذا المتجر فورًا. يمكنك دعوته مرة أخرى لاحقًا.",
    removeMember: "إزالة العضو",
    sent: "أُرسلت الدعوة إلى {email}.",
    cancel: "إلغاء",
    sending: "جارٍ الإرسال…",
    send: "إرسال الدعوة",
  },
} satisfies Messages;

function TeamSection() {
  const t = useT(TEAM_STRINGS);
  const { locale } = useLocale();
  const describeError = useErrorMessage();
  const workspaceId = useWorkspaceId();
  const { user } = useAuth();
  const toast = useToast();

  const data = useAsync(
    () =>
      Promise.all([
        apiClient.listWorkspaceMembers(workspaceId),
        apiClient.listPendingInvites(workspaceId),
        apiClient.listWorkspaceRoles(workspaceId),
      ]).then(([members, invites, roles]) => ({ members, invites, roles })),
    [workspaceId]
  );

  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<WorkspaceMember | null>(null);

  const reload = () => data.refresh({ silent: true });
  const members = data.data?.members ?? [];
  const invites = data.data?.invites ?? [];
  const roles = data.data?.roles ?? [];

  async function changeRole(member: WorkspaceMember, roleId: string) {
    try {
      await apiClient.updateMemberRole(workspaceId, member.id, roleId);
      toast.success(t.roleUpdated);
      reload();
    } catch (err) {
      toast.error(describeError(err));
    }
  }

  async function resend(invite: WorkspaceInvite) {
    try {
      await apiClient.resendInvite(workspaceId, invite.id);
      toast.success(fmt(t.resent, { email: invite.invitedEmail ?? "" }));
    } catch (err) {
      toast.error(describeError(err));
    }
  }

  async function confirmRemove() {
    if (!removing) return;
    await apiClient.removeMember(workspaceId, removing.id);
    toast.success(t.removed);
    setRemoving(null);
    reload();
  }

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <h2 className="font-display text-base font-semibold text-ink">{t.title}</h2>
          <HelpMark>{t.intro}</HelpMark>
        </div>
        <Button onClick={() => setInviting(true)} disabled={roles.length === 0} data-search-anchor="invite-member">
          {t.invite}
        </Button>
      </div>

      <DataState loading={data.loading} error={data.error} onRetry={() => data.refresh()}>
        <div className="mt-4 space-y-8">
          <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className={TABLE_HEAD}>
                  <th className="px-4 py-3 font-medium">{t.member}</th>
                  <th className="px-4 py-3 font-medium">{t.role}</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {members.map((member) => {
                  const isSelf = Boolean(member.user && user && member.user.id === user.id);
                  return (
                    <tr key={member.id} className="border-b border-line last:border-0">
                      <td className="px-4 py-3">
                        <div className="font-medium text-ink">
                          {member.user?.fullName || member.user?.email || "—"}
                          {isSelf && (
                            <span className="ms-1.5 text-xs font-normal text-ink-soft">{t.you}</span>
                          )}
                        </div>
                        {member.user?.email && (
                          <div className="text-xs text-ink-soft">{member.user.email}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isSelf ? (
                          <span className="text-ink-soft">{roleName(member.role, locale)}</span>
                        ) : (
                          <Select
                            aria-label={fmt(t.roleFor, { email: member.user?.email ?? t.member })}
                            value={member.role.id}
                            onChange={(e) => changeRole(member, e.target.value)}
                            className="max-w-[220px]"
                          >
                            {roles.map((role) => (
                              <option key={role.id} value={role.id}>
                                {roleName(role, locale)}
                              </option>
                            ))}
                          </Select>
                        )}
                      </td>
                      <td className="px-4 py-3 text-end">
                        {isSelf ? (
                          <span
                            className="text-xs text-ink-soft"
                            title={t.notSelf}
                          >
                            —
                          </span>
                        ) : (
                          <IconButton icon={IconDelete} label={t.remove} className="hover:bg-danger-soft hover:text-danger" onClick={() => setRemoving(member)} />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {invites.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-medium text-ink">{t.pending}</h3>
              <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className={TABLE_HEAD}>
                      <th className="px-4 py-3 font-medium">{t.email}</th>
                      <th className="px-4 py-3 font-medium">{t.role}</th>
                      <th className="px-4 py-3 font-medium" />
                    </tr>
                  </thead>
                  <tbody>
                    {invites.map((invite) => (
                      <tr key={invite.id} className="border-b border-line last:border-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-ink">{invite.invitedEmail}</span>
                            <StatusBadge value="invited" text={t.invited} tone="warning" />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-ink-soft">{roleName(invite.role, locale)}</td>
                        <td className="px-4 py-3 text-end">
                          <Button size="sm" variant="ghost" onClick={() => resend(invite)}>
                            {t.resend}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </DataState>

      <Modal
        open={inviting}
        onClose={() => setInviting(false)}
        title={t.invite}
        description={t.inviteHint}
      >
        <InviteMemberForm
          roles={roles}
          onCancel={() => setInviting(false)}
          onDone={() => {
            setInviting(false);
            reload();
          }}
        />
      </Modal>

      <ConfirmDialog
        open={removing !== null}
        title={
          removing?.user
            ? fmt(t.removeTitle, { name: removing.user.fullName || removing.user.email })
            : t.removeThis
        }
        description={t.removeBody}
        confirmLabel={t.removeMember}
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={confirmRemove}
      />
    </section>
  );
}

function InviteMemberForm({
  roles,
  onCancel,
  onDone,
}: {
  roles: WorkspaceRole[];
  onCancel: () => void;
  onDone: () => void;
}) {
  const t = useT(TEAM_STRINGS);
  const { locale } = useLocale();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  // Translated by code: an account that hasn't confirmed its email yet can't
  // be invited (INVITEE_NOT_CONFIRMED), which the inviter must understand.
  const describeError = useErrorMessage();
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState(roles[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setSaving(true);
    try {
      const payload: InviteMemberPayload = { email: email.trim(), roleId };
      await apiClient.inviteMember(workspaceId, payload);
      toast.success(fmt(t.sent, { email: payload.email }));
      onDone();
    } catch (err) {
      const fields = getFieldErrors(err);
      setFieldErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(describeError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {formError && <Alert variant="danger">{formError}</Alert>}

      <TextField
        label={t.email}
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={fieldErrors.email}
        placeholder="teammate@example.com"
      />

      <Field label={t.role} required error={fieldErrors.roleId}>
        {({ id }) => (
          <Select id={id} value={roleId} onChange={(e) => setRoleId(e.target.value)}>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {roleName(role, locale)}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <div className="flex justify-end gap-3 pt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          {t.cancel}
        </Button>
        <Button type="submit" disabled={saving || !email.trim() || !roleId}>
          {saving ? t.sending : t.send}
        </Button>
      </div>
    </form>
  );
}
