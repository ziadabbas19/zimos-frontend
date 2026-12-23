import { useState } from "react";
import { IconButton } from "@/components/IconButton";
import { IconEdit } from "@/components/icons";
import { reportsBoardSetTargets, type ReportsBoardTargetMetric, type ReportsBoardTargets } from "@store-builder/api-client";
import { Button, Card, cn } from "@store-builder/ui";
import { HelpMark } from "@/components/HelpMark";
import { TextField } from "@/components/Field";
import { MoneyInput } from "@/components/MoneyInput";
import { Sheet } from "@/components/Sheet";
import { useToast } from "@/components/Toast";
import { formatCount } from "@/lib/analytics";
import { apiClient } from "@/lib/apiClient";
import { useErrorMessage } from "@/lib/errorMessages";
import { majorToMinor, minorToMajorInput } from "@/lib/format";
import { fmt, getIntlLocale, useCommon, useT, type Messages } from "@/i18n/LocaleContext";
import { formatRate } from "../reports/parts";
import { formatMetric } from "./boardMetrics";
import { BOARD_WORDS } from "./boardWords";

const STRINGS = {
  en: {
    title: "Targets for {month}",
    dialogTitle: "Monthly targets",
    dialogHint: "The number to reach by the end of each month. Leave a box empty for no target.",
    edit: "Edit targets",
    of: "of {target}",
    reached: "Target reached",
    onTrack: "On track",
    behind: "Behind",
    ahead: "The mark on each bar is where today should be: day {day} of {days}.",
    invalid: "Enter a whole number above zero, or leave it empty.",
    invalidMoney: "Enter an amount above zero, or leave it empty.",
    saved: "Targets saved.",
  },
  ar: {
    title: "أهداف {month}",
    dialogTitle: "الأهداف الشهرية",
    dialogHint: "الرقم المطلوب الوصول إليه بنهاية كل شهر. اترك الخانة فارغة إن لم يكن لها هدف.",
    edit: "تعديل الأهداف",
    of: "من {target}",
    reached: "تحقق الهدف",
    onTrack: "على المسار",
    behind: "متأخر",
    ahead: "العلامة على كل شريط هي المفترض الوصول إليه اليوم: اليوم {day} من {days}.",
    invalid: "أدخل رقمًا صحيحًا أكبر من صفر، أو اتركها فارغة.",
    invalidMoney: "أدخل مبلغًا أكبر من صفر، أو اتركها فارغة.",
    saved: "تم حفظ الأهداف.",
  },
} satisfies Messages;

const isMoney = (metric: ReportsBoardTargetMetric) => metric === "totalSales" || metric === "deliveredSales";

/** The month so far against each target; nothing until the store has one. */
export function TargetsCard({ targets, onEdit }: { targets: ReportsBoardTargets; onEdit?: () => void }) {
  const t = useT(STRINGS);
  const words = useT(BOARD_WORDS);
  if (targets.targets.length === 0) return null;
  const [year, month] = targets.month.split("-").map(Number);
  const monthName = new Intl.DateTimeFormat(getIntlLocale(), { month: "long" }).format(new Date(year, month - 1, 1));
  const pace = targets.day / targets.days;
  return (
    <Card className="min-w-0 gap-0 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <h2 className="text-[13px] leading-5 font-semibold text-ink">{fmt(t.title, { month: monthName })}</h2>
          <HelpMark>{fmt(t.ahead, { day: formatCount(targets.day), days: formatCount(targets.days) })}</HelpMark>
        </div>
        {onEdit && (
          <IconButton icon={IconEdit} label={t.edit} onClick={onEdit} />
        )}
      </div>
      <ul className="mt-3 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {targets.targets.map(({ metric, target, current }) => {
          const share = current / target;
          const state = share >= 1 ? "reached" : share >= pace ? "onTrack" : "behind";
          return (
            <li key={metric} className="min-w-0">
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="text-ink-soft">{words[metric]}</span>
                <span className={cn("text-xs font-medium", state === "behind" ? "text-danger" : "text-success")}>{t[state]}</span>
              </div>
              <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 text-ink tabular-nums">
                <bdi className="text-lg font-semibold">{formatMetric(metric, current, targets.currency)}</bdi>
                <span className="text-xs text-ink-soft">{fmt(t.of, { target: formatMetric(metric, target, targets.currency) })}</span>
                <bdi className="ms-auto text-xs font-medium">{formatRate(share * 100)}</bdi>
              </p>
              <div aria-hidden className="relative mt-1.5 h-2.5 rounded-full bg-primary-soft">
                <div
                  className={cn("h-full rounded-full", state === "reached" ? "bg-success" : "bg-linear-to-r from-primary to-[var(--color-cyan)] rtl:bg-linear-to-l")}
                  style={{ width: `${Math.min(100, share * 100)}%` }}
                />
                <span className="absolute -top-0.5 h-3.5 w-0.5 rounded-full bg-ink" style={{ insetInlineStart: `${Math.min(99, pace * 100)}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

type Draft = Partial<Record<ReportsBoardTargetMetric, string>>;

function draftOf(targets: ReportsBoardTargets): Draft {
  return Object.fromEntries(targets.targets.map(({ metric, target }) => [metric, isMoney(metric) ? minorToMajorInput(target) : String(target)]));
}

/** What a box says as the API's number: null for an empty one, NaN for one that is no target. */
function valueOf(metric: ReportsBoardTargetMetric, text: string | undefined): number | null {
  if (!text?.trim()) return null;
  const value = isMoney(metric) ? majorToMinor(text) : Number(text);
  return Number.isInteger(value) && value > 0 ? value : NaN;
}

/** The store's monthly targets, one box each. Mount it when it opens, so it starts from the saved ones. */
export function TargetsDialog({
  workspaceId,
  targets,
  onClose,
  onSaved,
}: {
  workspaceId: string;
  targets: ReportsBoardTargets;
  onClose: () => void;
  onSaved: (targets: ReportsBoardTargets) => void;
}) {
  const t = useT(STRINGS);
  const words = useT(BOARD_WORDS);
  const common = useCommon();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [draft, setDraft] = useState<Draft>(() => draftOf(targets));
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const values = targets.metrics.map((metric) => [metric, valueOf(metric, draft[metric])] as const);
    setChecked(true);
    if (values.some(([, value]) => Number.isNaN(value))) return;
    setSaving(true);
    setError(null);
    try {
      onSaved(await reportsBoardSetTargets(apiClient, workspaceId, Object.fromEntries(values)));
      toast.success(t.saved);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={t.dialogTitle}
      description={t.dialogHint}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {common.cancel}
          </Button>
          <Button disabled={saving} onClick={() => void save()}>
            {saving ? common.saving : common.save}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {targets.metrics.map((metric) => {
          const props = {
            label: words[metric],
            value: draft[metric] ?? "",
            error: checked && Number.isNaN(valueOf(metric, draft[metric])) ? (isMoney(metric) ? t.invalidMoney : t.invalid) : undefined,
          };
          const change = (value: string) => setDraft((d) => ({ ...d, [metric]: value }));
          return isMoney(metric) ? (
            <MoneyInput key={metric} {...props} currency={targets.currency} onChange={change} />
          ) : (
            <TextField key={metric} {...props} inputMode="numeric" onChange={(event) => change(event.target.value)} />
          );
        })}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}
