import { cn } from "@store-builder/ui";
import { IconCheck, IconPause } from "@/components/icons";
import { StatusBadge } from "@/components/StatusBadge";
import { useT } from "@/i18n/LocaleContext";
import { APP_STRINGS } from "./appStrings";
import type { AppState } from "./useAppLibrary";

/**
 * Where an app stands, as a mark: a green tick for one that is in, the word
 * only where something is to be done. The word of a tick is read out and shown
 * on hover.
 */
export function AppStateMark({ state, label }: { state: AppState; /** Said beside the tick, when there is more to say than that it is in. */ label?: string }) {
  const t = useT(APP_STRINGS);
  if (state === "attention" || state === "none") return <AppStateText state={state} />;
  const paused = state === "paused";
  const Glyph = paused ? IconPause : IconCheck;
  if (label) {
    return (
      <span className="relative z-10 inline-flex h-7 items-center gap-1 rounded-full bg-success-soft px-2 text-xs font-semibold whitespace-nowrap text-success tabular-nums">
        <Glyph className="size-3.5 shrink-0" strokeWidth={2.75} aria-hidden />
        {label}
      </span>
    );
  }
  return (
    <span title={t[state]} className={cn("relative z-10 grid size-7 place-items-center rounded-full", paused ? "bg-accent-soft text-accent-dark" : "bg-success-soft text-success")}>
      <Glyph className="size-4" strokeWidth={2.75} aria-hidden />
      <span className="sr-only">{t[state]}</span>
    </span>
  );
}

/** Where an app stands. Only what needs a hand is filled: the rest is quiet ink. */
export function AppStateText({ state }: { state: AppState }) {
  const t = useT(APP_STRINGS);
  if (state === "attention") return <StatusBadge value="attention" tone="danger" text={t.attention} />;
  if (state === "none") return <span className="inline-flex min-h-7 items-center rounded-full bg-primary-soft px-3 text-[13px] font-semibold text-primary">{t.connect}</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft">
      {state !== "paused" && <IconCheck className="size-3.5" strokeWidth={2.5} aria-hidden />}
      {t[state]}
    </span>
  );
}
