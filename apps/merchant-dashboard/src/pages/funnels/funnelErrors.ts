import { ApiError } from "@store-builder/api-client";
import { getErrorMessage } from "@/lib/errors";
import { useErrorMessage } from "@/lib/errorMessages";
import { draftRefusal } from "@/lib/goLive";
import { useT, type Messages } from "@/i18n/LocaleContext";

// The funnels' error sentences, apart from funnelAdapter.ts: that one brings
// every block of the page editor with it, which the list has no use for.

const ERROR_STRINGS = {
  en: {
    permission: "You don't have permission to manage or publish funnels. Ask a workspace owner to update your role.",
    subscription:
      "Your subscription has expired, so new funnels can't be created until it's renewed. Existing funnels keep working. See Settings → Plan and referral code.",
    suspended: "This store has been suspended by Zimos, so new funnels can't be created. Contact Zimos support.",
    notPublished: "Publish this funnel before pausing or resuming it.",
    keyTaken: "A step with this key already exists in the funnel. Reload and try again.",
  },
  ar: {
    permission: "ليست لديك صلاحية لإدارة مسارات البيع أو نشرها. اطلب من مالك مساحة العمل تحديث دورك.",
    subscription:
      "انتهى اشتراكك، لذلك لا يمكن إنشاء مسارات بيع جديدة حتى يُجدَّد. مسارات البيع الحالية تعمل كالمعتاد. راجع قسم خطتي.",
    suspended: "أوقفت Zimos هذا المتجر، لذلك لا يمكن إنشاء مسارات بيع جديدة. تواصل مع دعم Zimos.",
    notPublished: "انشر مسار البيع أولًا قبل إيقافه مؤقتًا أو استئنافه.",
    keyTaken: "توجد خطوة بنفس المعرّف في مسار البيع. أعد التحميل وحاول مرة أخرى.",
  },
} satisfies Messages;

export function isSubscriptionError(err: unknown): boolean {
  return err instanceof ApiError && (err.code === "SUBSCRIPTION_REQUIRED" || err.status === 402);
}

/** Bilingual message for funnel API errors (403 permission or suspension, 402 subscription, known 409s). */
export function useFunnelErrorMessage(): (err: unknown) => string {
  const t = useT(ERROR_STRINGS);
  const shared = useErrorMessage();
  return (err: unknown) => {
    // A draft store's refusal and the plan's monthly funnel limit have their
    // own sentences (lib/errorMessages); neither is an expired subscription
    // or a missing permission.
    if (draftRefusal(err) || (err instanceof ApiError && err.code === "PLAN_LIMIT_REACHED")) return shared(err);
    if (isSubscriptionError(err)) return t.subscription;
    if (err instanceof ApiError) {
      if (err.code === "STORE_SUSPENDED") return t.suspended;
      if (err.status === 403) return t.permission;
      if (err.code === "FUNNEL_NOT_PUBLISHED") return t.notPublished;
      if (err.code === "FUNNEL_STEP_KEY_TAKEN") return t.keyTaken;
    }
    return getErrorMessage(err);
  };
}

/** The funnel a create or a duplicate left half made, when it failed after making it. */
export function partialFunnelIdOf(err: unknown): string | null {
  const id = (err as { partialFunnelId?: unknown } | null)?.partialFunnelId;
  return typeof id === "string" ? id : null;
}
