import { useEffect, useId, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { IconCaretRight, IconCelebrate, IconDraft, IconExternal, IconPlus } from "@/components/icons";
import { Button, Input, Label, Alert, ZLoader } from "@store-builder/ui";
import { apiErrorDetails, isApiErrorCode, storeDesignSaveCountry, type BusinessType, type PublicPlan, type Workspace } from "@store-builder/api-client";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/context/AuthContext";
import { useSlugCheck } from "@/lib/useSlugCheck";
import { HelpMark } from "@/components/HelpMark";
import { suggestSlug, storeHost, storeUrl } from "@/lib/storeAddress";
import { useErrorMessage } from "@/lib/errorMessages";
import { StoresUnavailable } from "@/routes/RequireWorkspace";
import { apiClient } from "@/lib/apiClient";
import { MULTI_ACCOUNT_ENABLED, STARTER_STORE_ENABLED } from "@/lib/features";
import { StoreAddressField } from "@/components/StoreAddressField";
import { CopyButton } from "@/components/CopyButton";
import { SignOutButton } from "@/components/SignOutButton";
import { StoreTile } from "@/components/shell/StoreTile";
import { storeLogoOf } from "@/lib/storeIcon";
import { PlanPicker, type PlanChoice } from "@/components/plans/PlanPicker";
import { BusinessTypeField } from "@/components/BusinessTypeField";
import { Select } from "@/components/Select";
import { STORE_COUNTRIES, countryHere, countryName } from "@/lib/storeCountries";
import { useLocale, useT, fmt, type Messages } from "@/i18n/LocaleContext";
import { AUTH_LINK, AuthLink, AuthShell } from "./AuthShell";
import { PlansStep } from "./subscription/PlansStep";

const STRINGS = {
  en: {
    choose: "Choose a store",
    setUp: "Set up your store",
    signedInAs: "Signed in as {email}.",
    signOut: "Sign out",
    switchAccount: "Switch account",
    open: "Open",
    createTitle: "Create a new store",
    storeName: "Store name",
    country: "Country it sells in",
    countryNone: "Choose later",
    planTitle: "Plan for this store",
    cancel: "Cancel",
    create: "Create store",
    creating: "Creating…",
    opening: "Setting up your store…",
    createFailed: "Couldn't create the store. Try again.",
    limitStores: "You've reached your plan's store limit ({used} of {max}). Upgrade one of your stores' plans to add another.",
    limitDrafts: "Subscribe to one of your stores before starting another.",
    planGone: "That plan is no longer available. Choose another one.",
    planRequired: "Choose a plan for this store.",
    liveTitle: "{name} is live",
    liveBody: "Share this link with customers.",
    samplesBody: "It opened with sample products of what you sell. Replace them with yours from Products; nobody can order a sample.",
    draftTitle: "{name} is ready to build",
    draftBody: "Your store is a draft. Subscribe when you're ready to publish it at this address.",
    addressError: "We couldn't give your store the address you picked. {error} It was created at the address below instead.",
    linkLabel: "Your store link",
    linkHint: "It's also at the top of your dashboard.",
    visit: "Visit store",
    copyLink: "Copy link",
  },
  ar: {
    choose: "اختر متجرًا",
    setUp: "إعداد متجرك",
    signedInAs: "مسجّل الدخول باسم {email}.",
    signOut: "تسجيل الخروج",
    switchAccount: "تبديل الحساب",
    open: "فتح",
    createTitle: "إنشاء متجر جديد",
    storeName: "اسم المتجر",
    country: "الدولة التي يبيع فيها",
    countryNone: "الاختيار لاحقًا",
    planTitle: "خطة هذا المتجر",
    cancel: "إلغاء",
    create: "إنشاء المتجر",
    creating: "جارٍ الإنشاء…",
    opening: "نجهّز متجرك…",
    createFailed: "تعذّر إنشاء المتجر. حاول مرة أخرى.",
    limitStores: "بلغت الحد الأقصى لعدد المتاجر في خطتك ({used} من {max}). رقِّ خطة أحد متاجرك لإضافة متجر آخر.",
    limitDrafts: "اشترك في أحد متاجرك قبل بدء متجر جديد.",
    planGone: "هذه الخطة لم تعد متاحة. اختر خطة أخرى.",
    planRequired: "اختر خطة لهذا المتجر.",
    liveTitle: "{name} يعمل الآن",
    liveBody: "شارك هذا الرابط مع عملائك.",
    samplesBody: "فتحناه بمنتجات تجريبية من مجالك. ضع منتجاتك مكانها من صفحة المنتجات؛ ولا يمكن لأحد طلب منتج تجريبي.",
    draftTitle: "{name} جاهز للبناء",
    draftBody: "متجرك مسودة. اشترك عندما تكون جاهزًا لنشره على هذا العنوان.",
    addressError: "تعذّر منح متجرك العنوان الذي اخترته. {error} وأُنشئ على العنوان أدناه بدلًا منه.",
    linkLabel: "رابط متجرك",
    linkHint: "تجده أيضًا أعلى لوحة التحكم.",
    visit: "زيارة المتجر",
    copyLink: "نسخ الرابط",
  },
} satisfies Messages;

export function WorkspacePickerPage() {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const { user, confirmed } = useAuth();
  const { workspaces, loading, error: listError, selectWorkspace, createWorkspace, applySavedWorkspace } = useWorkspace();
  const navigate = useNavigate();
  const errorMessage = useErrorMessage();
  const addressId = useId();
  const planHeadingId = useId();
  const createId = useId();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  // Until the merchant touches the address it follows the name, so the common
  // case needs no thought. Once they have edited it, it is theirs and the name
  // stops overwriting it.
  const [slugEdited, setSlugEdited] = useState(false);
  // What the store sells: one tap ("other" adds a few words). Needed when the store opens by it.
  const [businessType, setBusinessType] = useState<BusinessType | null>(null);
  const [businessOther, setBusinessOther] = useState("");
  // Where it sells: this device's own country to start with, so a store is never left without one.
  const [country, setCountry] = useState(countryHere);
  const [creating, setCreating] = useState(false);
  // With stores already, the page is for opening one: the form waits behind
  // its button, or is open when the link asked for a new store (?new=1).
  const [params] = useSearchParams();
  const [adding, setAdding] = useState(params.get("new") === "1");
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ workspace: Workspace; addressError?: string; draft: boolean; samples: boolean } | null>(null);
  // While the server requires plans, a store after the first is created on a
  // plan chosen here (the first one takes the plan chosen at sign-up).
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [planRequired, setPlanRequired] = useState(false);
  const [plan, setPlan] = useState<PlanChoice>({ planId: null, billingCycle: "monthly" });

  const slugCheck = useSlugCheck(slug);
  const hasStores = workspaces.length > 0;
  // Open while the first store is being made too: the list has it before the next screen shows.
  const formOpen = adding || creating || !hasStores;
  const askForPlan = planRequired && plans.length > 0 && hasStores;

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([apiClient.getSignupOptions(), apiClient.listPublicPlans()]).then(([opts, list]) => {
      if (cancelled) return;
      setPlanRequired(opts.status === "fulfilled" && opts.value.planRequired);
      setPlans(list.status === "fulfilled" ? list.value : []);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function onNameChange(value: string) {
    setName(value);
    if (!slugEdited) setSlug(suggestSlug(value));
  }

  function onSlugChange(value: string) {
    setSlugEdited(true);
    setSlug(value);
  }

  function goToDashboard(workspaceId: string) {
    selectWorkspace(workspaceId);
    navigate("/");
  }

  function describe(err: unknown): string {
    if (isApiErrorCode(err, "PLAN_LIMIT_REACHED")) {
      const details = apiErrorDetails<{ limit?: string; max?: number; used?: number }>(err);
      if (details?.limit === "draft_stores") return t.limitDrafts;
      return fmt(t.limitStores, { max: details?.max ?? "", used: details?.used ?? "" });
    }
    if (isApiErrorCode(err, "PLAN_NOT_AVAILABLE")) return t.planGone;
    if (isApiErrorCode(err, "PLAN_REQUIRED")) return t.planRequired;
    return errorMessage(err) || t.createFailed;
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (askForPlan && !plan.planId) {
      setError(t.planRequired);
      return;
    }
    setCreating(true);
    try {
      const result = await createWorkspace(name.trim(), slug, {
        plan: askForPlan && plan.planId ? { planId: plan.planId, billingCycle: plan.billingCycle } : undefined,
        businessType,
        businessTypeOther: businessType === "other" ? businessOther.trim() || null : null,
      });
      // Store settings → General; the store is made either way, and it can be set there.
      if (country) await storeDesignSaveCountry(apiClient, result.workspace.id, country).catch(() => null);
      // A store made while subscriptions are required starts as a draft.
      const access = await apiClient.getWorkspaceAccess(result.workspace.id).catch(() => null);
      const draft = Boolean(access?.draft);
      // The store is made either way; without its first site, its page asks for a template as before.
      let samples = false;
      if (STARTER_STORE_ENABLED) {
        const publish = confirmed && access !== null && !draft;
        const saved = await import("./website/gallery/starterStore")
          .then(({ startStore }) => startStore(result.workspace, businessType, { publish }))
          .catch(() => null);
        if (saved) applySavedWorkspace(saved);
        samples = publish && Boolean(saved);
      }
      setCreated({ ...result, draft, samples });
    } catch (err) {
      setError(describe(err));
    } finally {
      setCreating(false);
    }
  }

  function closeForm() {
    setAdding(false);
    setError(null);
  }

  // The address has to be known-good before the store is created: a store can
  // be moved afterwards, but the merchant should not find that out by being
  // given an address they didn't choose.
  const canSubmit = name.trim().length > 0 && slugCheck.status === "available" && (!STARTER_STORE_ENABLED || businessType !== null) && !creating;

  if (created) {
    return <StoreCreated {...created} onOpenDashboard={() => goToDashboard(created.workspace.id)} />;
  }

  // Not read is not "none yet": the first-store form is only for an account without stores.
  if (listError && !hasStores && !loading) return <StoresUnavailable />;

  return (
    <AuthShell size={formOpen ? "lg" : "md"}>
      <h1 className="font-display text-2xl leading-8 font-semibold text-ink sm:text-[1.75rem] sm:leading-9">{hasStores ? t.choose : t.setUp}</h1>
      <p className="mt-1 text-sm break-words text-ink-soft">{fmt(t.signedInAs, { email: user?.email ?? "" })}</p>

      {loading ? (
        <div className="mt-10 flex justify-center text-ink-soft">
          <ZLoader />
        </div>
      ) : (
        <>
          {hasStores && (
            <ul className="mt-6 divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper-raised">
              {workspaces.map((workspace) => (
                <li key={workspace.id}>
                  <button
                    type="button"
                    onClick={() => goToDashboard(workspace.id)}
                    className="group flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-start transition-colors hover:bg-primary-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                  >
                    <StoreTile name={workspace.name} logo={storeLogoOf(workspace)} className="size-12 rounded-[0.75rem] text-lg" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-ink">{workspace.name}</span>
                      <span className="block truncate text-xs text-ink-soft">
                        <bdi dir="ltr">{storeHost(workspace.slug)}</bdi>
                      </span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary">
                      {t.open}
                      <IconCaretRight className="size-4 rtl:-scale-x-100" aria-hidden />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {!formOpen ? (
            <Button variant="outline" className="mt-4 min-h-12 w-full" onClick={() => setAdding(true)}>
              <IconPlus className="size-4" aria-hidden />
              {t.createTitle}
            </Button>
          ) : (
            <section className={hasStores ? "mt-8 border-t border-line pt-6" : "mt-6"} aria-labelledby={hasStores ? createId : undefined}>
              {hasStores && (
                <h2 id={createId} className="font-display text-base font-semibold text-ink">
                  {t.createTitle}
                </h2>
              )}
              <form onSubmit={handleCreate} className={hasStores ? "mt-4 space-y-4" : "space-y-4"}>
                {error && <Alert variant="danger">{error}</Alert>}
                <div className="space-y-1.5">
                  <Label htmlFor="workspaceName">{t.storeName}</Label>
                  <Input
                    id="workspaceName"
                    required
                    autoFocus={hasStores}
                    value={name}
                    onChange={(e) => onNameChange(e.target.value)}
                    placeholder={t.storeName}
                    className="min-h-11"
                  />
                </div>

                <StoreAddressField id={addressId} value={slug} onChange={onSlugChange} state={slugCheck} disabled={creating} />

                <BusinessTypeField
                  value={businessType}
                  other={businessOther}
                  onChange={setBusinessType}
                  onOtherChange={setBusinessOther}
                  disabled={creating}
                  starter={STARTER_STORE_ENABLED}
                />

                <div className="space-y-1.5">
                  <Label htmlFor="workspaceCountry">{t.country}</Label>
                  <Select id="workspaceCountry" value={country} disabled={creating} onChange={(e) => setCountry(e.target.value)} className="min-h-11">
                    <option value="">{t.countryNone}</option>
                    {STORE_COUNTRIES.map((code) => (
                      <option key={code} value={code}>
                        {countryName(code, locale)}
                      </option>
                    ))}
                  </Select>
                </div>

                {askForPlan && (
                  <div className="space-y-2">
                    <h3 id={planHeadingId} className="text-sm font-medium text-ink">
                      {t.planTitle}
                    </h3>
                    <PlanPicker plans={plans} value={plan} onChange={setPlan} disabled={creating} labelledBy={planHeadingId} />
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <Button type="submit" className="min-h-11" disabled={!canSubmit}>
                    {creating ? (STARTER_STORE_ENABLED ? t.opening : t.creating) : t.create}
                  </Button>
                  {hasStores && (
                    <Button type="button" variant="outline" className="min-h-11" disabled={creating} onClick={closeForm}>
                      {t.cancel}
                    </Button>
                  )}
                </div>
              </form>
            </section>
          )}
        </>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6">
        {/* No account menu on this page: the sign-in page lists the accounts of this device. */}
        {MULTI_ACCOUNT_ENABLED && <AuthLink to="/login">{t.switchAccount}</AuthLink>}
        <SignOutButton className={AUTH_LINK}>{t.signOut}</SignOutButton>
      </div>
    </AuthShell>
  );
}

/**
 * What a merchant sees the moment their store exists: the store's link (the
 * first time it has a public address, and the thing they will need to send to
 * someone), then the plans (PlansStep) with "Explore first, decide later",
 * which goes straight to the dashboard. A draft store's address works once it
 * is subscribed, which the screen says instead of calling it live.
 */
function StoreCreated({
  workspace,
  addressError,
  draft,
  samples,
  onOpenDashboard,
}: {
  workspace: Workspace;
  addressError?: string;
  draft: boolean;
  /** It has its trade's sample products on it. */
  samples: boolean;
  onOpenDashboard: () => void;
}) {
  const t = useT(STRINGS);
  const url = storeUrl(workspace.slug);

  return (
    <AuthShell size="lg" className="max-w-5xl">
      <div className="max-w-2xl">
        <div className={draft ? "flex size-12 items-center justify-center rounded-full bg-primary-soft" : "flex size-12 items-center justify-center rounded-full bg-success-soft"}>
          {draft ? <IconDraft className="size-6 text-primary" aria-hidden /> : <IconCelebrate className="size-6 text-success" aria-hidden />}
        </div>
        <h1 className="mt-4 font-display text-3xl font-medium text-ink">
          {fmt(draft ? t.draftTitle : t.liveTitle, { name: workspace.name })}
        </h1>
        <p className="mt-2 text-sm text-ink-soft">{draft ? t.draftBody : t.liveBody}</p>
        {samples && <p className="mt-1 text-sm text-ink-soft">{t.samplesBody}</p>}

        {addressError && (
          <Alert variant="danger" className="mt-6">
            {fmt(t.addressError, { error: addressError })}
          </Alert>
        )}

        <div className="mt-6 rounded-[var(--radius-card)] border border-line bg-paper-raised p-5">
          <div className="flex items-center gap-1.5">
            <Label>{t.linkLabel}</Label>
            <HelpMark>{t.linkHint}</HelpMark>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {draft ? (
              <span className="font-display text-lg font-medium break-all text-ink" dir="ltr">
                {storeHost(workspace.slug)}
              </span>
            ) : (
              <a href={url} target="_blank" rel="noreferrer" className="font-display text-lg font-medium break-all text-primary hover:underline" dir="ltr">
                {storeHost(workspace.slug)}
              </a>
            )}
            <CopyButton value={url} label={t.copyLink} />
            {!draft && (
              <Button variant="outline" className="min-h-11" asChild>
                <a href={url} target="_blank" rel="noreferrer">
                  <IconExternal className="size-4" aria-hidden />
                  {t.visit}
                </a>
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-10">
        <PlansStep onExplore={onOpenDashboard} />
      </div>
    </AuthShell>
  );
}
