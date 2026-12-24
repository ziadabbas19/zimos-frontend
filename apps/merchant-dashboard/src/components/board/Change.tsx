import { IconArrowDownRight, IconArrowOut } from "@/components/icons";
import { cn } from "@store-builder/ui";
import { formatPercentValue } from "@/lib/format";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { up: "up", down: "down", same: "no change", none: "nothing to compare with" },
  ar: { up: "زيادة", down: "نقص", same: "بدون تغيير", none: "لا يوجد ما يُقارن به" },
} satisfies Messages;

// On its own ground: a figure among others in one card.
const PILL = {
  good: "rounded-md bg-success-soft px-1.5 py-0.5 text-success",
  bad: "rounded-md bg-danger-soft px-1.5 py-0.5 text-danger",
  same: "rounded-md bg-paper-sunken px-1.5 py-0.5 text-ink-soft",
};
const INK = { good: "text-success", bad: "text-danger", same: "text-ink-soft" };
// The status greens and reds do not hold their contrast on the globe's dark label.
const LIT = {
  good: "rounded-full bg-black/25 px-2 py-0.5 text-[#a9f7cb]",
  bad: "rounded-full bg-black/25 px-2 py-0.5 text-[#ffc9c2]",
  same: "rounded-full bg-black/25 px-2 py-0.5 text-white/85",
};

/**
 * The change against the comparison period, in percent. The arrow says the
 * direction and the colour whether it is good news: `inverted` flips the
 * colour for a figure that should fall (returns, refunds). `lit` is for the
 * dark card, `pill` for a figure among others.
 */
export function Change({ percent, inverted, lit, pill, className }: { percent: number | null | undefined; inverted?: boolean; lit?: boolean; pill?: boolean; className?: string }) {
  const t = useT(STRINGS);
  if (percent === null || percent === undefined) {
    return (
      <span className={cn("text-xs", lit ? "text-white/85" : "text-ink-soft", className)}>
        <span aria-hidden>—</span>
        <span className="sr-only">{t.none}</span>
      </span>
    );
  }
  const up = percent > 0.05;
  const down = percent < -0.05;
  const tone = !up && !down ? "same" : up === !inverted ? "good" : "bad";
  const Icon = down ? IconArrowDownRight : IconArrowOut;
  return (
    <span
      data-tone={tone}
      className={cn("inline-flex items-center gap-0.5 text-xs font-medium whitespace-nowrap tabular-nums", (lit ? LIT : pill ? PILL : INK)[tone], className)}
    >
      {tone !== "same" && <Icon className="size-3.5" aria-hidden />}
      <span className="sr-only">{up ? t.up : down ? t.down : t.same}</span>
      <bdi dir="ltr">{formatPercentValue(Math.abs(percent) / 100)}</bdi>
    </span>
  );
}
