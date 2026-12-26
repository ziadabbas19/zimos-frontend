import { useState } from "react";
import { Link } from "react-router-dom";
import { IconCheckCircle2, IconCircle, IconClose } from "@/components/icons";
import { Card, cn } from "@store-builder/ui";
import { dashboardSetupGuide, type SetupStepKey } from "@store-builder/api-client";
import { CUSTOM_DOMAINS_ENABLED } from "@/lib/features";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { useT, fmt, type Messages } from "@/i18n/LocaleContext";
import { SETUP_AT } from "@/lib/appPages";

const STRINGS = {
  en: {
    title: "Get your store ready",
    progress: "{completed} of {total} steps done",
    optional: "Optional",
    hide: "Hide the setup guide",
    doneSteps: "Done",
    go: "Set up",
    product: "Add your first product",
    productHint: "A name, a few words, a price and a photo are enough to start.",
    website: "Publish your store",
    websiteHint: "Pick a template, adjust it and publish.",
    payment: "Choose how customers pay",
    paymentHint: "Cash on delivery works from day one; add a gateway for cards.",
    shipping: "Set up shipping",
    shippingHint: "Set a delivery price. Until you do, orders arrive with delivery at 0.",
    domain: "Connect your own domain",
    domainHint: "Sell on yourstore.com instead of the Zimos address.",
    pixel: "Add an ad pixel",
    pixelHint: "So Meta, TikTok or Snapchat can measure your campaigns.",
    order: "Receive your first order",
    orderHint: "Place a test order from your storefront to see the whole flow.",
  },
  ar: {
    title: "جهّز متجرك",
    progress: "تم {completed} من {total} خطوات",
    optional: "اختياري",
    hide: "إخفاء دليل الإعداد",
    doneSteps: "خطوات خلصت",
    go: "ابدأ",
    product: "أضف أول منتج",
    productHint: "اسم ووصف قصير وسعر وصورة تكفي للبداية.",
    website: "انشر متجرك",
    websiteHint: "اختر قالبًا، عدّله ثم انشره.",
    payment: "حدّد طرق الدفع",
    paymentHint: "الدفع عند الاستلام يعمل من أول يوم؛ أضف بوابة دفع للبطاقات.",
    shipping: "جهّز الشحن",
    shippingHint: "حدّد سعر التوصيل. قبل ذلك تصلك الطلبات وسعر الشحن فيها 0.",
    domain: "اربط دومينك الخاص",
    domainHint: "بِع على yourstore.com بدل عنوان زيموس.",
    pixel: "أضف بيكسل إعلانات",
    pixelHint: "حتى تقيس ميتا أو تيك توك أو سناب شات حملاتك.",
    order: "استقبل أول طلب",
    orderHint: "اعمل طلبًا تجريبيًا من متجرك لترى الدورة كاملة.",
  },
} satisfies Messages;

const STEP_LINK: Record<SetupStepKey, string> = {
  product: "/catalog/new",
  website: "/website",
  payment: "/payments",
  shipping: "/shipping",
  domain: "/settings",
  pixel: SETUP_AT.pixels,
  order: "/orders",
};

const hiddenKey = (workspaceId: string) => `zimos.setupGuide.hidden.${workspaceId}`;

/**
 * Setup guide (SPEC §18.6): the launch checklist on the home page, ticked from
 * what the store really has. It leaves on its own once every required step is
 * done, and can be hidden before that.
 */
export function SetupGuideCard({ className }: { className?: string }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const guide = useAsync(() => dashboardSetupGuide(apiClient, workspaceId), [workspaceId]);
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(hiddenKey(workspaceId)) === "1";
    } catch {
      return false;
    }
  });

  // The home page already has its own loading and error states; the guide is
  // an extra, so it only appears once it has something to say.
  if (hidden || !guide.data || guide.data.done) return null;
  const { completed, total, percent } = guide.data;
  // The own-domain step (optional) only while merchant domains are switched on.
  const steps = guide.data.steps.filter((step) => CUSTOM_DOMAINS_ENABLED || step.key !== "domain");
  // The one to do now: the first required step still open. It is the lit one.
  const next = steps.find((step) => !step.done && !step.optional)?.key;
  const done = steps.filter((step) => step.done);
  // What is still open, the required steps before the optional ones.
  const open = steps.filter((step) => !step.done).sort((a, b) => Number(Boolean(a.optional)) - Number(Boolean(b.optional)));

  function hide() {
    setHidden(true);
    try {
      localStorage.setItem(hiddenKey(workspaceId), "1");
    } catch {
      /* private mode — hidden for this visit only */
    }
  }

  return (
    <Card className={cn("gap-0 p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-ink">{t.title}</h2>
          <p className="mt-0.5 text-sm text-ink-soft">{fmt(t.progress, { completed, total })}</p>
        </div>
        <span className="tabular-nums text-2xl font-semibold text-primary">{percent}%</span>
        <button type="button" onClick={hide} aria-label={t.hide} title={t.hide} className="cursor-pointer rounded-md p-1 text-ink-soft hover:bg-primary-soft hover:text-ink">
          <IconClose className="size-4" aria-hidden />
        </button>
      </div>
      <div
        role="progressbar"
        aria-label={t.title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-line"
      >
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
      </div>

      {/* What is done is a line of ticks: the room goes to the steps still open. */}
      {done.length > 0 && (
        <ul aria-label={t.doneSteps} className="mt-4 flex flex-wrap gap-1.5">
          {done.map((step) => (
            <li key={step.key}>
              <Link
                to={STEP_LINK[step.key]}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-success/10 px-3 text-[13px] text-ink-soft transition-colors hover:text-ink pointer-coarse:min-h-11"
              >
                <IconCheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
                {t[step.key]}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {open.map((step) => (
          <li key={step.key}>
            <Link
              to={STEP_LINK[step.key]}
              className={cn(
                "flex h-full items-start gap-3 rounded-[0.5rem] border border-line p-3 transition-colors hover:border-primary/40",
                step.key === next && "border-primary/40 bg-primary-soft"
              )}
            >
              <IconCircle className="mt-0.5 size-5 shrink-0 text-ink-soft" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink">
                  {t[step.key]}
                  {step.optional && <span className="ms-2 text-xs font-normal text-ink-soft">({t.optional})</span>}
                </span>
                <span className="mt-0.5 block text-xs text-ink-soft">{t[`${step.key}Hint`]}</span>
              </span>
              {step.key === next && (
                <span className="shrink-0 self-center rounded-[var(--radius)] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{t.go}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
