import { Fragment } from "react";
import type { AutomationStep, AutomationStepType } from "@store-builder/api-client";
import { cn } from "@store-builder/ui";
import { useT } from "@/i18n/LocaleContext";
import { IconTile, type TileTone } from "@/components/IconTile";
import {
  IconActivity,
  IconBell,
  IconCaretRight,
  IconCard,
  IconConfirm,
  IconCourier,
  IconDownload,
  IconEmail,
  IconFailed,
  IconFlow,
  IconLightning,
  IconLink,
  IconLostOrders,
  IconMessage,
  IconNoAnswer,
  IconRefresh,
  IconReturns,
  IconReviews,
  IconSchedule,
  IconShipping,
  IconSuccess,
  IconTag,
  IconTimer,
  IconUserAdd,
  IconWhatsApp,
  type IconComponent,
} from "@/components/icons";
import { AUTOMATION_STRINGS, stepShort, stepSummary, triggerLabel } from "./automationText";

/** What each trigger looks like: the picture says which moment of an order it is. */
const TRIGGER_FACE: Record<string, { icon: IconComponent; tone: TileTone }> = {
  "order.created": { icon: IconConfirm, tone: "blue" },
  "order.confirmed": { icon: IconSuccess, tone: "green" },
  "order.rejected": { icon: IconFailed, tone: "red" },
  "order.cancelled": { icon: IconFailed, tone: "red" },
  "order.shipped": { icon: IconShipping, tone: "teal" },
  "order.out_for_delivery": { icon: IconCourier, tone: "orange" },
  "order.delivered": { icon: IconReviews, tone: "amber" },
  "order.unreachable": { icon: IconNoAnswer, tone: "red" },
  "order.postponed": { icon: IconSchedule, tone: "amber" },
  "order.returned": { icon: IconReturns, tone: "red" },
  "order.payment_failed": { icon: IconCard, tone: "red" },
  "order.digital_delivered": { icon: IconDownload, tone: "cyan" },
  "checkout.abandoned": { icon: IconLostOrders, tone: "violet" },
  "lost_order.created": { icon: IconLostOrders, tone: "violet" },
  "review.request": { icon: IconReviews, tone: "amber" },
  "lead.created": { icon: IconUserAdd, tone: "cyan" },
  "subscription.renewal_failed": { icon: IconRefresh, tone: "red" },
};

const STEP_ICON: Record<AutomationStepType, IconComponent> = {
  wait: IconTimer,
  whatsapp_template: IconWhatsApp,
  sms: IconMessage,
  email: IconEmail,
  webhook: IconLink,
  add_tag: IconTag,
  set_status: IconActivity,
  notify_team: IconBell,
};

export function TriggerTile({ trigger, muted = false }: { trigger: string; muted?: boolean }) {
  const { icon: Glyph, tone } = TRIGGER_FACE[trigger] ?? { icon: IconFlow, tone: "blue" as const };
  return (
    <IconTile tone={tone} className={cn("size-10 rounded-xl transition-opacity", muted && "opacity-50")}>
      <Glyph />
    </IconTile>
  );
}

const CHIP = "inline-flex h-7 max-w-64 items-center gap-1.5 rounded-lg px-2 text-xs font-medium";

/**
 * An automation read from start to end on one line: what sets it off, then
 * each step it takes. `detailed` names what a step sends (the merchant's own
 * automations); a ready-made one says only what kind of step it is.
 */
export function AutomationFlow({ trigger, steps, detailed = false }: { trigger: string; steps: AutomationStep[]; detailed?: boolean }) {
  const at = useT(AUTOMATION_STRINGS);
  return (
    <ol className="flex flex-wrap items-center gap-x-1 gap-y-1.5">
      <li className={cn(CHIP, "bg-primary-soft text-primary-dark dark:text-primary")}>
        <IconLightning className="size-3.5 shrink-0" aria-hidden />
        <span className="truncate">{triggerLabel(at, trigger)}</span>
      </li>
      {steps.map((step, i) => {
        const Glyph = STEP_ICON[step.type] ?? IconFlow;
        const summary = stepSummary(at, step);
        return (
          <Fragment key={i}>
            <li aria-hidden className="text-ink-soft/60">
              <IconCaretRight className="size-3.5 rtl:-scale-x-100" />
            </li>
            <li title={summary} className={cn(CHIP, "bg-paper text-ink-soft")}>
              <Glyph className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate" dir="auto">
                {detailed ? summary : stepShort(at, step)}
              </span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
