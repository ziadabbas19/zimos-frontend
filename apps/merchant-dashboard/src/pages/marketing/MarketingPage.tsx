import { useCallback, useMemo, useState } from "react";
import { IconLink2 } from "@/components/icons";
import { siFacebook, siGoogle, siInstagram, siSnapchat, siTiktok, siWhatsapp } from "simple-icons";
import { Card, cn } from "@store-builder/ui";
import { HelpMark } from "@/components/HelpMark";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { STOREFRONT_URL } from "@/lib/storefrontUrl";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { PageHeader } from "@/components/PageHeader";
import { TextField } from "@/components/Field";
import { CopyButton } from "@/components/CopyButton";
import { TrackingPixelsSection } from "./TrackingPixelsSection";
import { PixelEventLogSection } from "./PixelEventLogSection";
import { PurchaseTimingSection } from "./PurchaseTimingSection";

const STRINGS = {
  en: {
    title: "Tracking tools",
    description: "Your pixels and tags, and tracked links for your ads.",
    utmTitle: "Tracked link for an ad",
    utmDesc: "UTM tags on a store link show which ad brought each visit. Nothing is saved: copy the link into your ad.",
    where: "Where the ad runs",
    other: "Other",
    path: "Store page",
    pathHint: "e.g. / or /products/your-product",
    source: "Source (utm_source)",
    medium: "Medium (utm_medium)",
    campaign: "Campaign name",
    campaignHint: "e.g. eid-sale",
    campaignMissing: "Without a campaign name, your reports show the visits but not which campaign brought them.",
    content: "Ad name",
    contentHint: "Optional: tells two ads of one campaign apart.",
    result: "Your link",
    copy: "Copy link",
  },
  ar: {
    title: "أدوات التتبع",
    description: "البيكسلات والأكواد، والروابط المتتبعة لإعلاناتك.",
    utmTitle: "رابط متتبع لإعلان",
    utmDesc: "علامات UTM على رابط المتجر تبيّن أي إعلان جاء بكل زيارة. لا يُحفظ شيء: انسخ الرابط إلى إعلانك.",
    where: "أين يُعرض الإعلان",
    other: "غير ذلك",
    path: "صفحة المتجر",
    pathHint: "مثلاً / أو /products/اسم-المنتج",
    source: "المصدر (utm_source)",
    medium: "الوسيلة (utm_medium)",
    campaign: "اسم الحملة",
    campaignHint: "مثلًا: eid-sale",
    campaignMissing: "بدون اسم حملة، تعرض تقاريرك الزيارات دون الحملة التي جاءت بها.",
    content: "اسم الإعلان",
    contentHint: "اختياري: يفرّق بين إعلانين في نفس الحملة.",
    result: "رابطك",
    copy: "انسخ الرابط",
  },
} satisfies Messages;

/**
 * Where an ad runs, as the link builder offers it: one press fills the source
 * and the medium the ad platforms and analytics tools expect. "Other" opens
 * both fields for anything else.
 */
const SOURCES = [
  {
    key: "facebook",
    name: "Facebook",
    icon: siFacebook,
    medium: "paid_social",
  },
  {
    key: "instagram",
    name: "Instagram",
    icon: siInstagram,
    medium: "paid_social",
  },
  { key: "tiktok", name: "TikTok", icon: siTiktok, medium: "paid_social" },
  {
    key: "snapchat",
    name: "Snapchat",
    icon: siSnapchat,
    medium: "paid_social",
  },
  { key: "google", name: "Google", icon: siGoogle, medium: "cpc" },
  { key: "whatsapp", name: "WhatsApp", icon: siWhatsapp, medium: "social" },
] as const;

/**
 * Marketing → "Tracking tools". With no pixel yet the page is the platform
 * picker and the link builder; the moment Purchase is reported joins them
 * once a pixel exists, and the server event log once one sends server events
 * — side by side on a wide screen. Neither says anything before that.
 */
export function MarketingPage() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const { currentWorkspace } = useWorkspace();
  // A test event sent from the pixels table shows up in the log below.
  const [logVersion, setLogVersion] = useState(0);
  const bumpLog = useCallback(() => setLogVersion((n) => n + 1), []);
  const [pixels, setPixels] = useState({ count: 0, server: 0 });
  const countPixels = useCallback((count: number, server: number) => setPixels({ count, server }), []);

  // Pure client-side tool; nothing here is stored or sent anywhere.
  const [utm, setUtm] = useState({
    path: "/",
    source: "facebook",
    medium: "paid_social",
    campaign: "",
    content: "",
  });
  const preset = SOURCES.find((s) => s.key === utm.source && s.medium === utm.medium);
  const [otherSource, setOtherSource] = useState(false);
  const customSource = otherSource || !preset;

  const link = useMemo(() => {
    const trimmed = utm.path.trim();
    const path = trimmed === "" || trimmed === "/" ? "" : trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    const query = new URLSearchParams();
    for (const [key, value] of [
      ["utm_source", utm.source],
      ["utm_medium", utm.medium],
      ["utm_campaign", utm.campaign],
      ["utm_content", utm.content],
    ] as const) {
      if (value.trim()) query.set(key, value.trim());
    }
    const base = `${STOREFRONT_URL}/store/${currentWorkspace?.slug || workspaceId}${path}`;
    const qs = query.toString();
    return qs ? `${base}?${qs}` : base;
  }, [utm, workspaceId, currentWorkspace?.slug]);

  const chip = (selected: boolean) =>
    cn(
      "flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none pointer-coarse:h-11",
      selected
        ? "border-primary bg-primary-soft text-primary-dark dark:text-primary"
        : "border-line bg-paper-raised text-ink hover:border-line-strong"
    );

  return (
    <div className="min-w-0 max-w-6xl">
      <PageHeader title={t.title} description={t.description} />

      <div className="space-y-6">
        <TrackingPixelsSection key={workspaceId} onEventsChanged={bumpLog} onCount={countPixels} />

        {pixels.count > 0 && (
          <div className={cn("grid items-start gap-6", pixels.server > 0 && "lg:grid-cols-2")}>
            <PurchaseTimingSection key={`timing-${workspaceId}`} />
            {/* The log lists what the server sent: it has something only beside a pixel with server events on. */}
            {pixels.server > 0 && <PixelEventLogSection key={`log-${workspaceId}`} reloadKey={logVersion} />}
          </div>
        )}

        <Card className="gap-0 p-4 sm:p-5">
          <div className="flex items-center gap-1.5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
              <IconLink2 className="size-4 text-primary" aria-hidden />
              {t.utmTitle}
            </h2>
            <HelpMark>{t.utmDesc}</HelpMark>
          </div>

          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-4">
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-ink">{t.where}</legend>
                <div className="flex flex-wrap gap-2">
                  {SOURCES.map((s) => {
                    const selected = !customSource && preset?.key === s.key;
                    return (
                      <button
                        key={s.key}
                        type="button"
                        aria-pressed={selected}
                        className={chip(selected)}
                        onClick={() => {
                          setOtherSource(false);
                          setUtm((prev) => ({
                            ...prev,
                            source: s.key,
                            medium: s.medium,
                          }));
                        }}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden focusable="false" className="size-4 shrink-0 fill-current">
                          <path d={s.icon.path} />
                        </svg>
                        {s.name}
                      </button>
                    );
                  })}
                  <button type="button" aria-pressed={customSource} className={chip(customSource)} onClick={() => {
                      // Another place: the last platform's source and medium are not its own.
                      if (!customSource) setUtm((prev) => ({ ...prev, source: "", medium: "" }));
                      setOtherSource(true);
                    }}
                  >
                    {t.other}
                  </button>
                </div>
              </fieldset>
              {customSource && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    label={t.source}
                    dir="ltr"
                    value={utm.source}
                    onChange={(e) => setUtm((prev) => ({ ...prev, source: e.target.value }))}
                  />
                  <TextField
                    label={t.medium}
                    dir="ltr"
                    value={utm.medium}
                    onChange={(e) => setUtm((prev) => ({ ...prev, medium: e.target.value }))}
                  />
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label={t.campaign}
                  dir="ltr"
                  value={utm.campaign}
                  placeholder={t.campaignHint}
                  onChange={(e) => setUtm((prev) => ({ ...prev, campaign: e.target.value }))}
                />
                <TextField
                  label={t.content}
                  dir="ltr"
                  value={utm.content}
                  hint={t.contentHint}
                  onChange={(e) => setUtm((prev) => ({ ...prev, content: e.target.value }))}
                />
              </div>
              <TextField
                label={t.path}
                dir="ltr"
                value={utm.path}
                hint={t.pathHint}
                onChange={(e) => setUtm((prev) => ({ ...prev, path: e.target.value }))}
              />
            </div>

            <div className="flex flex-col rounded-xl bg-paper-sunken p-4 lg:self-start">
              <p className="mb-2 text-sm font-medium text-ink">{t.result}</p>
              <code
                dir="ltr"
                className="break-all rounded-lg bg-paper-raised px-3 py-2.5 text-xs leading-relaxed text-ink ring-1 ring-line"
              >
                {link}
              </code>
              {utm.campaign.trim() === "" && <p className="mt-2 text-xs leading-5 text-ink-soft">{t.campaignMissing}</p>}
              <CopyButton
                value={link}
                label={t.copy}
                className="mt-3 justify-center rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-dark"
              />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
