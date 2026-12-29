import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, cn, ZLoader } from "@store-builder/ui";
import type { FunnelProblem } from "@store-builder/api-client";
import { IconArrowDown, IconArrowRight, IconCopy, IconDelete, IconDraft, IconEdit, IconMoreActions, IconPlus, IconTag, IconWarning } from "@/components/icons";
import { fmt, useLocale, useT, textIn } from "@/i18n/LocaleContext";
import type { UiEdge, UiEdgeCondition, UiFunnel, UiStep, UiStepType } from "../funnelAdapter";
import { CANVAS_STRINGS, STEP_TYPE_LABELS } from "../FunnelEditorPage.strings";
import { StepStatsLine, useStepStats, type StepStats } from "../FlowMapTools";
import { isOfferType, pathOrder } from "../funnelFlow";
import { pageElementCount } from "../funnelPages";
import { MAP_STRINGS } from "../canvas/strings";
import { PANE_STRINGS } from "../panes/paneStrings";
import { StepTypePicker, StepTypeTile } from "../panes/StepTypePicker";
import { EDGE_TONE, STEP_TYPES, type OfferInfo } from "./funnelMeta";
import { buttonLabelOf } from "./StepInspector";

/**
 * The funnel as the shopper walks it: one numbered card per step from top to
 * bottom, and between two cards what takes the shopper from one to the other
 * ("After they order", "If they accept"). A way out that skips ahead is a line
 * on its card naming the step it goes to. It reads the same in both
 * directions of writing and fits a phone without panning, which is why the
 * editor opens on it; the map (FlowCanvas) is the other view of the same
 * steps, for drawing arrows by hand.
 */

export interface FlowPathProps {
  /** The funnel with the path's steps only (generic pages left out). */
  funnel: UiFunnel;
  /** The key of the one step visitors start on; null when there is not exactly one. */
  entryKey: string | null;
  selectedKey: string | null;
  problemsByStep: Map<string, FunnelProblem[]>;
  offerIndex: Map<string, OfferInfo>;
  /** False while the offer catalog is still loading. */
  catalogLoaded: boolean;
  onSelect: (key: string) => void;
  onAddAfter: (fromKey: string, type: UiStepType) => void;
  onInsert: (edgeId: string, type: UiStepType) => void;
  onOpenPage: (key: string) => void;
  onRenameStep: (step: UiStep) => void;
  onDuplicateStep: (step: UiStep) => void;
  onDeleteStep: (step: UiStep) => void;
  /** Drawn at the start of the bar over the path (the Path / Map switch). */
  leading?: ReactNode;
  /** Drawn under the path (the funnel's other pages). */
  children?: ReactNode;
}

const MENU_ITEM = "min-h-9 gap-2.5 pointer-coarse:min-h-11";

export function FlowPath({
  funnel,
  entryKey,
  selectedKey,
  problemsByStep,
  offerIndex,
  catalogLoaded,
  onSelect,
  onAddAfter,
  onInsert,
  onOpenPage,
  onRenameStep,
  onDuplicateStep,
  onDeleteStep,
  leading,
  children,
}: FlowPathProps) {
  const t = useT(MAP_STRINGS);
  const { path, loose } = useMemo(() => pathOrder(funnel.steps, funnel.edges, entryKey), [funnel.steps, funnel.edges, entryKey]);
  const numberOf = useMemo(() => new Map(path.map((s, i) => [s.key, i + 1])), [path]);
  const stats = useStepStats(funnel.id || null);
  const body = useRef<HTMLDivElement>(null);

  // A step picked somewhere else (just added, or named by a problem) is brought into sight.
  useEffect(() => {
    if (!selectedKey) return;
    const card = [...(body.current?.querySelectorAll<HTMLElement>("[data-step-key]") ?? [])].find((el) => el.dataset.stepKey === selectedKey);
    card?.scrollIntoView?.({ block: "nearest" });
  }, [selectedKey]);

  const waysOut = (key: string) => funnel.edges.filter((e) => e.fromStepKey === key).sort((a, b) => b.priority - a.priority);
  const nameOf = (key: string) => funnel.steps.find((s) => s.key === key)?.name ?? "";

  const card = (step: UiStep, next: UiStep | undefined) => {
    const ways = waysOut(step.key);
    // An offer with one answer leading somewhere and the other nowhere: the shopper who gives that one is stuck.
    const unanswered: UiEdgeCondition[] =
      isOfferType(step.type) && ways.length > 0 && !ways.some((e) => e.condition === "always")
        ? (["accepted_offer", "declined_offer"] as const).filter((c) => !ways.some((e) => e.condition === c))
        : [];
    return (
      <PathCard
        step={step}
        number={numberOf.get(step.key) ?? null}
        selected={step.key === selectedKey}
        problems={problemsByStep.get(step.key)?.length ?? 0}
        offer={step.offerId ? offerIndex.get(step.offerId) : undefined}
        catalogLoaded={catalogLoaded}
        stats={stats.byKey.get(step.key)}
        onSelect={() => onSelect(step.key)}
        onOpenPage={() => onOpenPage(step.key)}
        onRename={() => onRenameStep(step)}
        onDuplicate={() => onDuplicateStep(step)}
        onDelete={() => onDeleteStep(step)}
      >
        {ways
          .filter((e) => e.toStepKey !== next?.key)
          .map((e) => (
            <li key={e.id} className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1">
              <WayPill step={step} edge={e} />
              <button
                type="button"
                onClick={() => onSelect(e.toStepKey)}
                className="inline-flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-full text-start text-sm text-ink-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:min-h-11"
              >
                <IconArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden />
                <span className="truncate">
                  {numberOf.has(e.toStepKey) ? fmt(t.goesTo, { n: numberOf.get(e.toStepKey) as number, name: nameOf(e.toStepKey) }) : fmt(t.goesToLoose, { name: nameOf(e.toStepKey) })}
                </span>
              </button>
              <InsertButton label={fmt(t.insertHere, { from: step.name, to: nameOf(e.toStepKey) })} onPick={(type) => onInsert(e.id, type)} />
            </li>
          ))}
        {unanswered.map((condition) => (
          <li key={condition} className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1">
            <WayPill step={step} edge={{ condition }} />
            <span className="min-w-0 flex-1 text-sm text-danger">{t.stopsHere}</span>
            <InsertButton label={fmt(t.addAfter, { name: step.name })} onPick={(type) => onAddAfter(step.key, type)} />
          </li>
        ))}
      </PathCard>
    );
  };

  return (
    <div data-slot="funnel-path" className="flex min-h-0 flex-col bg-paper">
      <div className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2 md:px-5">
        {leading}
        {stats.available && funnel.status !== "draft" && stats.picker}
      </div>
      <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-2 pb-10 md:px-5">
        <div className="mx-auto w-full max-w-xl">
          <ol aria-label={t.pathLabel}>
            {path.map((step, i) => {
              const next = path[i + 1];
              const ways = waysOut(step.key);
              return (
                <li key={step.key}>
                  {card(step, next)}
                  {next ? (
                    <Between
                      step={step}
                      next={next}
                      ways={ways.filter((e) => e.toStepKey === next.key)}
                      from={funnel.edges.filter((e) => e.toStepKey === next.key && numberOf.has(e.fromStepKey)).map((e) => ({ edge: e, step: path[(numberOf.get(e.fromStepKey) as number) - 1], n: numberOf.get(e.fromStepKey) as number }))}
                      onInsert={onInsert}
                    />
                  ) : step.type === "thank_you" ? (
                    <p className="pt-3 text-center text-xs leading-5 text-ink-soft">{t.pathEnd}</p>
                  ) : null}
                  {/* A step with no way out that is not the end: the next one is added from here. */}
                  {ways.length === 0 && step.type !== "thank_you" && (
                    <div className="flex justify-center py-3">
                      <StepTypePicker
                        title={t.pickType}
                        align="center"
                        onPick={(type) => onAddAfter(step.key, type)}
                        trigger={
                          <Button type="button" variant="outline" className="h-11 rounded-full px-5" aria-label={fmt(t.addAfter, { name: step.name })}>
                            <IconPlus className="size-4" aria-hidden /> {t.addHere}
                          </Button>
                        }
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          {loose.length > 0 && (
            <section className="mt-8 space-y-3" data-slot="funnel-path-loose">
              <div>
                <h2 className="text-sm font-semibold text-ink">{t.looseTitle}</h2>
                <p className="text-xs leading-5 text-ink-soft">{t.looseBody}</p>
              </div>
              {loose.map((step) => (
                <div key={step.key}>{card(step, undefined)}</div>
              ))}
            </section>
          )}

          {children && <div className="mt-8">{children}</div>}
        </div>
      </div>
    </div>
  );
}

/** What sends the shopper this way, in the colour the answer has on the map. */
function WayPill({ step, edge }: { step: UiStep; edge: Pick<UiEdge, "condition" | "sourceElementId"> }) {
  const t = useT(MAP_STRINGS);
  const tone = EDGE_TONE[edge.condition];
  const Glyph = tone.icon;
  const button = edge.condition === "clicked_through" && edge.sourceElementId ? buttonLabelOf(step, edge.sourceElementId) : null;
  const words: Record<UiEdgeCondition, string> = {
    always: t.whenAlways,
    completed_checkout: t.whenOrdered,
    accepted_offer: t.whenYes,
    declined_offer: t.whenNo,
    clicked_through: button ? fmt(t.whenButton, { label: button }) : t.whenAnyButton,
  };
  return (
    <span className={cn("inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium", tone.pill)}>
      {Glyph && <Glyph className="size-3.5 shrink-0" aria-hidden />}
      <span className="truncate">{words[edge.condition]}</span>
    </span>
  );
}

/** "+" on a way out: put a step in the middle of it. */
function InsertButton({ label, onPick }: { label: string; onPick: (type: UiStepType) => void }) {
  const t = useT(MAP_STRINGS);
  return (
    <StepTypePicker
      title={t.pickType}
      align="center"
      onPick={onPick}
      trigger={
        <button
          type="button"
          aria-label={label}
          title={t.addHere}
          className="relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong bg-paper-raised text-ink-soft before:absolute before:-inset-1.5 before:content-[''] hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <IconPlus className="size-4" aria-hidden />
        </button>
      }
    />
  );
}

/** Between two cards: the ways from the upper one to the lower, or, when there are none, where the lower one is reached from. */
function Between({
  step,
  next,
  ways,
  from,
  onInsert,
}: {
  step: UiStep;
  next: UiStep;
  ways: UiEdge[];
  from: Array<{ edge: UiEdge; step: UiStep; n: number }>;
  onInsert: (edgeId: string, type: UiStepType) => void;
}) {
  const t = useT(MAP_STRINGS);
  if (ways.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 py-4">
        {from.map(({ edge, step: source, n }) => (
          <span key={edge.id} className="inline-flex max-w-full items-center gap-1.5 text-xs text-ink-soft">
            {fmt(t.comesFrom, { n })}
            <WayPill step={source} edge={edge} />
          </span>
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center">
      <span aria-hidden className="h-3 w-0.5 rounded-full bg-line-strong" />
      <div className="flex max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 py-1">
        {ways.map((e) => (
          <span key={e.id} className="inline-flex min-w-0 max-w-full items-center gap-2">
            <WayPill step={step} edge={e} />
            <InsertButton label={fmt(t.insertHere, { from: step.name, to: next.name })} onPick={(type) => onInsert(e.id, type)} />
          </span>
        ))}
      </div>
      <IconArrowDown aria-hidden className="size-5 text-ink-soft" />
    </div>
  );
}

function PathCard({
  step,
  number,
  selected,
  problems,
  offer,
  catalogLoaded,
  stats,
  onSelect,
  onOpenPage,
  onRename,
  onDuplicate,
  onDelete,
  children,
}: {
  step: UiStep;
  /** Its place on the path; null for a step off it. */
  number: number | null;
  selected: boolean;
  problems: number;
  offer: OfferInfo | undefined;
  catalogLoaded: boolean;
  stats: StepStats | undefined;
  onSelect: () => void;
  onOpenPage: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  /** The ways out that do not lead to the card under this one. */
  children: ReactNode[];
}) {
  const t = useT(MAP_STRINGS);
  const pinned = useT(CANVAS_STRINGS);
  const pane = useT(PANE_STRINGS);
  const { locale } = useLocale();
  const showsOffer = STEP_TYPES[step.type].needsOffer || step.offerId !== null;
  const empty = pageElementCount(step.tree) === 0;
  const hasWays = children.flat().length > 0;
  return (
    <article
      data-slot="funnel-path-card"
      data-step-key={step.key}
      data-selected={selected ? "" : undefined}
      className={cn(
        "scroll-my-6 rounded-[1.25rem] bg-paper-raised p-2 shadow-[var(--shadow-card)] ring-1",
        selected ? "ring-2 ring-primary" : problems > 0 ? "ring-danger/60" : "ring-line"
      )}
    >
      <div className="flex items-start gap-1">
        <button
          type="button"
          onClick={onSelect}
          aria-current={selected ? "true" : undefined}
          className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-[0.875rem] p-2 text-start focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span className="relative shrink-0">
            <StepTypeTile type={step.type} className="size-11" />
            {number !== null && (
              <span className="absolute -start-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-[11px] leading-none font-semibold text-paper tabular-nums">
                <span aria-hidden>{fmt("{n}", { n: number })}</span>
                <span className="sr-only">{fmt(t.stepNumber, { n: number })}</span>
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] leading-6 font-semibold break-words text-ink" dir="auto">
              {step.name}
            </span>
            <span className="block text-[13px] leading-5 text-ink-soft">{textIn(STEP_TYPE_LABELS, locale)[step.type]}</span>
            {showsOffer && (
              <span className={cn("mt-1 flex min-w-0 items-center gap-1.5 text-[13px] leading-5", step.offerId && (offer || !catalogLoaded) ? "text-ink" : "text-danger")}>
                <IconTag className="size-3.5 shrink-0" aria-hidden />
                <span className="min-w-0 truncate" dir="auto">
                  {!step.offerId ? pinned.noOffer : offer ? fmt(pinned.offerOf, { offer: offer.offerName, product: offer.productName }) : catalogLoaded ? pinned.offerUnknown : <ZLoader size="sm" />}
                </span>
              </span>
            )}
            {empty && <span className="mt-1 block text-[13px] leading-5 text-danger">{pinned.emptyPage}</span>}
          </span>
          {problems > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger">
              <IconWarning className="size-3.5" aria-hidden />
              {fmt(pinned.toFix, { n: problems })}
            </span>
          )}
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label={fmt(pane.rowMenu, { name: step.name })}
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
              />
            }
          >
            <IconMoreActions className="size-5" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            <DropdownMenuItem className={MENU_ITEM} onClick={onOpenPage}>
              <IconDraft className="size-4" aria-hidden />
              {pane.openPage}
            </DropdownMenuItem>
            <DropdownMenuItem className={MENU_ITEM} onClick={onRename}>
              <IconEdit className="size-4" aria-hidden />
              {pane.rename}
            </DropdownMenuItem>
            <DropdownMenuItem className={MENU_ITEM} onClick={onDuplicate}>
              <IconCopy className="size-4" aria-hidden />
              {pane.duplicate}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" className={MENU_ITEM} onClick={onDelete}>
              <IconDelete className="size-4" aria-hidden />
              {pane.remove}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-end justify-between gap-3 px-2 pb-1">
        <div className="min-w-0">{stats && stats.visits > 0 && <StepStatsLine stats={stats} />}</div>
        <Button type="button" variant="outline" className="h-9 shrink-0 rounded-full px-4 pointer-coarse:h-11" aria-label={fmt(t.openPageOf, { name: step.name })} onClick={onOpenPage}>
          <IconDraft className="size-4" aria-hidden /> {t.openPage}
        </Button>
      </div>

      {hasWays && <ul className="mx-2 mt-2 border-t border-line pt-1">{children}</ul>}
    </article>
  );
}
