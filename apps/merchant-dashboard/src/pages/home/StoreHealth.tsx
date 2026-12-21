import { dashboardSetupGuide, funnelsList, type SetupStepKey } from "@store-builder/api-client";
import { cn } from "@store-builder/ui";
import { IconCheck, IconWarning } from "@/components/icons";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";

const STRINGS = {
  en: {
    fine: "Your store is published, with products on sale and a way to pay.",
    product: "No product is on sale, so nobody can order.",
    website: "Your store is not published: shoppers cannot open it.",
    payment: "No payment method is on, so nobody can finish an order.",
    fix: "Fix it",
  },
  ar: {
    fine: "متجرك منشور، وفيه منتجات معروضة وطريقة دفع مفعّلة.",
    product: "لا يوجد منتج معروض للبيع، فلا أحد يستطيع الطلب.",
    website: "متجرك غير منشور: العملاء لا يستطيعون فتحه.",
    payment: "لا توجد طريقة دفع مفعّلة، فلا أحد يستطيع إكمال الطلب.",
    fix: "أصلِحها",
  },
} satisfies Messages;

/** What an order cannot do without. */
const NEEDED = { product: "/catalog", website: "/website", payment: "/payments" } satisfies Partial<Record<SetupStepKey, string>>;
type Needed = keyof typeof NEEDED;

/**
 * Can a shopper buy right now? One quiet line when yes, one alert for each
 * thing in the way when not. For a store that has sold before: a new one is
 * told the same by its setup guide. The subscription has its own banner
 * (components/AccessBanner).
 */
export function StoreHealth({ className }: { className?: string }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const guide = useAsync(() => dashboardSetupGuide(apiClient, workspaceId).catch(() => null), [workspaceId]);
  // A store may sell from funnels alone, with no website to publish.
  const funnels = useAsync(() => funnelsList(apiClient, workspaceId).catch(() => null), [workspaceId]);
  const steps = guide.data?.steps;
  if (!steps?.some((step) => step.key === "order" && step.done) || funnels.loading) return null;

  const missing = (Object.keys(NEEDED) as Needed[]).filter((key) => steps.some((step) => step.key === key && !step.done));
  const wrong = missing.filter((key) => key !== "website" || funnels.data?.length === 0);

  if (wrong.length > 0) {
    return (
      <ul className={cn("space-y-2", className)}>
        {wrong.map((key) => (
          <li key={key} role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger-soft px-4 py-3">
            <IconWarning className="size-5 shrink-0 text-danger" aria-hidden />
            <span className="min-w-0 flex-1 text-sm font-medium text-ink">{t[key]}</span>
            <ViewLink to={NEEDED[key]} className="rounded text-sm font-semibold text-danger underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger pointer-coarse:py-3">
              {t.fix}
            </ViewLink>
          </li>
        ))}
      </ul>
    );
  }
  if (missing.length > 0) return null;
  return (
    <p className={cn("flex items-center gap-1.5 text-sm text-ink-soft", className)}>
      <IconCheck className="size-4 shrink-0 text-success" aria-hidden />
      {t.fine}
    </p>
  );
}
