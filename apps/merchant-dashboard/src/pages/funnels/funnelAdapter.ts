/**
 * Maps the real funnels API (packages/api-client/src/endpoints/funnels.ts) onto
 * the editor's UI model, and implements the multi-request flows the backend has
 * no single endpoint for: diff-save, duplicate and create-from-starter.
 *
 * CANVAS POSITIONS: backend steps have no x/y columns, but `seo` is validated
 * with Joi `.unknown(true)` and stored as JSONB, so node position and list order
 * are persisted server-side in `step.seo.zimosCanvas = { x, y, order }`
 * (not localStorage). `builderData` is deep-validated as a page tree, so it is
 * never used for editor metadata.
 *
 * STEP CONTENT: each step's `builderData` is a page tree, edited in the funnel
 * editor's page view with the website editor's block library and inspector.
 * It is carried on `UiStep.tree` (normalised; the rest of the tree is kept
 * verbatim) and sent on update only when it actually changed, so a save that
 * only moves a card never rewrites a page. New steps start from their step
 * type's starting page (funnelPages.ts), which always passes the publish check.
 */
import {
  ApiError,
  funnelsCreate,
  funnelsCreateEdge,
  funnelsCreateStep,
  funnelsDeleteEdge,
  funnelsDeleteStep,
  funnelsGet,
  funnelsListEdges,
  funnelsListSteps,
  funnelsUpdate,
  funnelsUpdateEdge,
  funnelsUpdateStep,
  type FunnelDetailDto,
  type FunnelDto,
  type FunnelEdgeConditionType,
  type FunnelEdgeDto,
  type FunnelEdgeUpdatePayload,
  type FunnelStatus,
  type FunnelStepDto,
  type FunnelStepTypeDto,
  type FunnelStepUpdatePayload,
  type PageTree,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import type { Locale } from "@/i18n/LocaleContext";
import { normalizeTree } from "../website/editor/blocks";
import { mergeDraft, mergeList, type Merged } from "../website/editor/shell/mergeDraft";
import { layoutFlow } from "./funnelFlow";
import { stepPageTree, type StepPageVariant } from "./funnelPages";

// ---------------------------------------------------------------- UI types --

export type { FunnelStatus };
export { isSubscriptionError, useFunnelErrorMessage } from "./funnelErrors";
export { funnelPublicUrl } from "./funnelUrl";
export type UiStepType = FunnelStepTypeDto;
export type UiEdgeCondition = FunnelEdgeConditionType;

export interface UiStep {
  /** Server id; null until the step is created on save. */
  id: string | null;
  /** Client-chosen, immutable after create, referenced by edges. */
  key: string;
  name: string;
  type: UiStepType;
  offerId: string | null;
  /** Checkout steps: the order bump offered on the step's form. */
  bumpOfferId: string | null;
  experimentId: string | null;
  /** Server seo object minus our canvas metadata. Round-tripped untouched. */
  seo: Record<string, unknown>;
  /** The step's page (`builderData`), normalised to a tree with a sections array. */
  tree: PageTree;
  /** Which stored page `tree` was made over; undefined: the next save goes in whatever is there. */
  draftVersion?: string;
  x: number;
  y: number;
}

export interface UiEdge {
  /** Stable React/UI id: the server id, or a temp id for unsaved edges. */
  id: string;
  serverId: string | null;
  fromStepKey: string;
  toStepKey: string;
  condition: UiEdgeCondition;
  /** clicked_through only: the button the path follows (funnelRouting.js); null = any. */
  sourceElementId?: string | null;
  priority: number;
}

export interface UiFunnel {
  id: string;
  name: string;
  subdomain: string | null;
  status: FunnelStatus;
  publishedRevisionId: string | null;
  publishedRevisionNumber: number | null;
  steps: UiStep[];
  edges: UiEdge[];
  createdAt: string;
  updatedAt: string;
}

export const CARD_GAP_X = 340;
const CANVAS_KEY = "zimosCanvas";

interface CanvasMeta {
  x: number;
  y: number;
  order: number;
}

function readCanvas(seo: Record<string, unknown> | null | undefined): CanvasMeta | null {
  const raw = seo?.[CANVAS_KEY] as Partial<CanvasMeta> | undefined;
  if (!raw || typeof raw.x !== "number" || typeof raw.y !== "number") return null;
  return { x: raw.x, y: raw.y, order: typeof raw.order === "number" ? raw.order : Number.MAX_SAFE_INTEGER };
}

function stripCanvas(seo: Record<string, unknown> | null | undefined): Record<string, unknown> {
  const { [CANVAS_KEY]: _omit, ...rest } = seo ?? {};
  return rest;
}

function withCanvas(step: UiStep, order: number): Record<string, unknown> {
  return { ...step.seo, [CANVAS_KEY]: { x: Math.round(step.x), y: Math.round(step.y), order } };
}

export function tempId(): string {
  return `tmp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Minimal non-empty page tree, same shape as the backend integration tests. */
export function starterTree(text: string) {
  return {
    version: 1,
    sections: [
      {
        id: "s1",
        type: "section",
        settings: {},
        rows: [
          {
            id: "r1",
            type: "row",
            settings: {},
            columns: [{ id: "c1", type: "column", span: 12, settings: {}, elements: [{ id: "e1", type: "text", props: { text } }] }],
          },
        ],
      },
    ],
  };
}

// ----------------------------------------------------------------- mapping --

export function toUiFunnel(dto: FunnelDetailDto): UiFunnel {
  const steps = dto.steps
    .map((s, i) => {
      const canvas = readCanvas(s.seo);
      return {
        order: canvas?.order ?? Number.MAX_SAFE_INTEGER,
        index: i,
        step: {
          id: s.id,
          key: s.key,
          name: s.name,
          type: s.stepType,
          offerId: s.offerId,
          bumpOfferId: s.bumpOfferId ?? null,
          experimentId: s.abTestExperimentId,
          seo: stripCanvas(s.seo),
          tree: normalizeTree(s.builderData),
          ...(s.draftVersion ? { draftVersion: s.draftVersion } : {}),
          x: canvas?.x ?? 40 + i * CARD_GAP_X,
          y: canvas?.y ?? 120,
        } satisfies UiStep,
      };
    })
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .map((e) => e.step);

  return {
    ...funnelBase(dto.funnel),
    publishedRevisionNumber: dto.publishedRevision?.revisionNumber ?? null,
    steps,
    edges: dto.edges.map((e) => ({
      id: e.id,
      serverId: e.id,
      fromStepKey: e.fromStepKey,
      toStepKey: e.toStepKey,
      // The runtime treats a null condition as "always".
      condition: e.condition?.type ?? "always",
      sourceElementId: typeof e.condition?.sourceElementId === "string" ? e.condition.sourceElementId : null,
      priority: e.priority,
    })),
  };
}

export function funnelBase(f: FunnelDto) {
  return {
    id: f.id,
    name: f.name,
    subdomain: f.subdomain,
    status: f.status,
    publishedRevisionId: f.publishedRevisionId,
    createdAt: f.createdAt,
    updatedAt: f.updatedAt,
  };
}

export async function loadUiFunnel(workspaceId: string, funnelId: string): Promise<UiFunnel | null> {
  try {
    return toUiFunnel(await funnelsGet(apiClient, workspaceId, funnelId));
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

/** Slug a key that is unique against every key in `taken`. */
export function uniqueStepKey(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  const root = base.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^[-_]+|[-_]+$/g, "") || "step";
  let key = root;
  let n = 2;
  while (used.has(key)) key = `${root}-${n++}`;
  return key;
}

// -------------------------------------------------------------- save diff --

export interface SaveProgress {
  done: number;
  total: number;
}

/** What one finished request changes in what is known: the saved copy gets what was sent, the one on screen its ids. */
export interface StoredChange {
  saved: (baseline: UiFunnel) => UiFunnel;
  /** Left out: nothing on screen changes with it. */
  shown?: (funnel: UiFunnel) => UiFunnel;
}

/** The step's page was saved from somewhere else since it was opened here (the pages' own 409, any of its codes). */
export const isChangedElsewhere = (err: unknown): boolean => err instanceof ApiError && err.status === 409 && (err.code ?? "").endsWith("_CHANGED");

/** A save stopped because `stepKey`'s page has a newer version on the server. */
export class StepChangedElsewhere extends Error {
  stepKey: string;
  constructor(stepKey: string) {
    super("The step was changed somewhere else");
    this.stepKey = stepKey;
  }
}

/** No answer, or the server failing on the way out: what was asked for may be done all the same. */
export const mayBeDone = (err: unknown) => !(err instanceof ApiError) || err.status >= 500;

/** What is being deleted may be gone already: from another tab, or by a save whose answer never came. */
async function deleted(request: Promise<unknown>) {
  try {
    await request;
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 404)) throw err;
  }
}

/**
 * Pushes `draft` to the server as a sequence of requests, in this order:
 * funnel rename -> create new steps -> update changed steps -> delete removed
 * edges -> update changed edges -> create new edges -> delete removed steps.
 * Stops (throws) on the first failing request.
 *
 * `onStored` hears of each request as it finishes, so a save that stops half
 * way goes on from there the next time instead of making the same steps again.
 * `unanswered` holds, between the tries of one editor, the new steps and paths
 * that were sent and never answered: they may exist already.
 */
export async function saveFunnelDiff(
  workspaceId: string,
  baseline: UiFunnel,
  draft: UiFunnel,
  onProgress?: (p: SaveProgress) => void,
  onStored?: (change: StoredChange) => void,
  unanswered: Set<string> = new Set()
) {
  const ops: Array<() => Promise<StoredChange>> = [];
  const fid = draft.id;

  if (draft.name.trim() && draft.name.trim() !== baseline.name) {
    ops.push(async () => {
      await funnelsUpdate(apiClient, workspaceId, fid, { name: draft.name.trim() });
      return { saved: (b) => ({ ...b, name: draft.name }) };
    });
  }

  /** The step under this key, made here or by an earlier try whose answer never came. */
  async function createStep(s: UiStep, order: number): Promise<FunnelStepDto> {
    const payload = {
      stepType: s.type,
      name: s.name.trim() || s.key,
      builderData: s.tree.sections.length > 0 ? s.tree : starterTree(s.name.trim() || s.key),
      ...(s.offerId ? { offerId: s.offerId } : {}),
      ...(s.type === "checkout" && s.bumpOfferId ? { bumpOfferId: s.bumpOfferId } : {}),
      seo: withCanvas(s, order),
    };
    try {
      return await funnelsCreateStep(apiClient, workspaceId, fid, { key: s.key, ...payload });
    } catch (err) {
      if (mayBeDone(err)) unanswered.add(s.key);
      if (!(err instanceof ApiError && err.code === "FUNNEL_STEP_KEY_TAKEN" && unanswered.has(s.key))) throw err;
      const made = (await funnelsListSteps(apiClient, workspaceId, fid)).find((step) => step.key === s.key);
      if (!made) throw err;
      return funnelsUpdateStep(apiClient, workspaceId, fid, made.id, { offerId: null, ...payload });
    }
  }

  async function createEdge(e: UiEdge): Promise<FunnelEdgeDto> {
    if (unanswered.has(e.id)) {
      const known = new Set([...baseline.edges, ...draft.edges].map((edge) => edge.serverId));
      const made = (await funnelsListEdges(apiClient, workspaceId, fid)).find(
        (edge) =>
          !known.has(edge.id) &&
          edge.fromStepKey === e.fromStepKey &&
          edge.toStepKey === e.toStepKey &&
          edge.priority === e.priority &&
          (edge.condition?.type ?? "always") === e.condition &&
          (edge.condition?.sourceElementId ?? null) === (e.sourceElementId ?? null)
      );
      if (made) return made;
    }
    try {
      return await funnelsCreateEdge(apiClient, workspaceId, fid, {
        fromStepKey: e.fromStepKey,
        toStepKey: e.toStepKey,
        condition: { type: e.condition, ...(e.sourceElementId ? { sourceElementId: e.sourceElementId } : {}) },
        priority: e.priority,
      });
    } catch (err) {
      if (mayBeDone(err)) unanswered.add(e.id);
      throw err;
    }
  }

  const baseSteps = new Map(baseline.steps.filter((s) => s.id).map((s) => [s.id as string, s]));
  const baseOrder = new Map(baseline.steps.map((s, i) => [s.key, i]));

  draft.steps.forEach((s, order) => {
    if (!s.id) {
      ops.push(async () => {
        const { id, draftVersion } = await createStep(s, order);
        return {
          saved: (b) => ({ ...b, steps: [...b.steps, { ...s, id, draftVersion }] }),
          shown: (f) => ({ ...f, steps: f.steps.map((step) => (step.id === null && step.key === s.key ? { ...step, id, draftVersion } : step)) }),
        };
      });
      return;
    }
    const before = baseSteps.get(s.id);
    if (!before) return;
    const patch: FunnelStepUpdatePayload = {};
    if (s.name !== before.name) patch.name = s.name.trim() || s.key;
    if (s.type !== before.type) patch.stepType = s.type;
    if (s.offerId !== before.offerId) patch.offerId = s.offerId;
    // A step that stops being a checkout loses its bump on the server by itself.
    if (s.bumpOfferId !== before.bumpOfferId && (s.type === "checkout" || s.bumpOfferId === null)) {
      patch.bumpOfferId = s.bumpOfferId;
    }
    if (JSON.stringify(s.tree) !== JSON.stringify(before.tree)) {
      patch.builderData = s.tree;
      if (s.draftVersion) patch.draftVersion = s.draftVersion;
    }
    if (s.x !== before.x || s.y !== before.y || order !== baseOrder.get(s.key) || JSON.stringify(s.seo) !== JSON.stringify(before.seo)) {
      patch.seo = withCanvas(s, order);
    }
    if (Object.keys(patch).length > 0) {
      const id = s.id;
      ops.push(async () => {
        const answer = await funnelsUpdateStep(apiClient, workspaceId, fid, id, patch).catch((err) => {
          // It may be this very save that is stored: the next one must not be taken for someone else's.
          if (patch.builderData && mayBeDone(err)) {
            onStored?.({ saved: (b) => b, shown: (f) => ({ ...f, steps: f.steps.map((step) => (step.id === id ? { ...step, draftVersion: undefined } : step)) }) });
          }
          throw isChangedElsewhere(err) ? new StepChangedElsewhere(s.key) : err;
        });
        // Only a save of the page itself moves its version on: any other answer may name a page not seen here.
        const version = patch.builderData ? { draftVersion: answer.draftVersion } : {};
        const at = (steps: UiStep[], change: (step: UiStep) => UiStep) => steps.map((step) => (step.id === id ? change(step) : step));
        return {
          saved: (b) => ({ ...b, steps: at(b.steps, () => ({ ...s, ...version })) }),
          shown: (f) => ({ ...f, steps: at(f.steps, (step) => ({ ...step, ...version })) }),
        };
      });
    }
  });

  const draftStepIds = new Set(draft.steps.map((s) => s.id).filter(Boolean));
  const removedSteps = baseline.steps.filter((s) => s.id && !draftStepIds.has(s.id));
  const removedKeys = new Set(removedSteps.map((s) => s.key));

  const draftEdgeIds = new Set(draft.edges.map((e) => e.serverId).filter(Boolean));
  for (const e of baseline.edges) {
    // Edges into a removed step are deleted by the server along with the step.
    if (e.serverId && !draftEdgeIds.has(e.serverId) && !removedKeys.has(e.fromStepKey) && !removedKeys.has(e.toStepKey)) {
      const id = e.serverId;
      ops.push(async () => {
        await deleted(funnelsDeleteEdge(apiClient, workspaceId, fid, id));
        return { saved: (b) => ({ ...b, edges: b.edges.filter((edge) => edge.serverId !== id) }) };
      });
    }
  }

  const baseEdges = new Map(baseline.edges.map((e) => [e.serverId, e]));
  for (const e of draft.edges) {
    if (!e.serverId) {
      ops.push(async () => {
        const { id } = await createEdge(e);
        const ids = { id, serverId: id };
        return {
          saved: (b) => ({ ...b, edges: [...b.edges, { ...e, ...ids }] }),
          shown: (f) => ({ ...f, edges: f.edges.map((edge) => (edge.id === e.id ? { ...edge, ...ids } : edge)) }),
        };
      });
      continue;
    }
    const before = baseEdges.get(e.serverId);
    if (!before) continue;
    const patch: FunnelEdgeUpdatePayload = {};
    if (e.fromStepKey !== before.fromStepKey) patch.fromStepKey = e.fromStepKey;
    if (e.toStepKey !== before.toStepKey) patch.toStepKey = e.toStepKey;
    if (e.condition !== before.condition || (e.sourceElementId ?? null) !== (before.sourceElementId ?? null)) {
      patch.condition = { type: e.condition, ...(e.sourceElementId ? { sourceElementId: e.sourceElementId } : {}) };
    }
    if (e.priority !== before.priority) patch.priority = e.priority;
    if (Object.keys(patch).length > 0) {
      const id = e.serverId;
      ops.push(async () => {
        await funnelsUpdateEdge(apiClient, workspaceId, fid, id, patch);
        return { saved: (b) => ({ ...b, edges: b.edges.map((edge) => (edge.serverId === id ? e : edge)) }) };
      });
    }
  }

  for (const s of removedSteps) {
    const id = s.id as string;
    ops.push(async () => {
      await deleted(funnelsDeleteStep(apiClient, workspaceId, fid, id));
      // Its paths go with it, on the server too.
      return {
        saved: (b) => ({
          ...b,
          steps: b.steps.filter((step) => step.id !== id),
          edges: b.edges.filter((edge) => edge.fromStepKey !== s.key && edge.toStepKey !== s.key),
        }),
      };
    });
  }

  // Edge creates must run after new steps exist but before steps are deleted;
  // re-order so every createEdge sits after all step creates/updates (already true)
  // and step deletes run last (already true). Execute sequentially.
  let done = 0;
  onProgress?.({ done, total: ops.length });
  for (const op of ops) {
    const change = await op();
    onStored?.(change);
    onProgress?.({ done: ++done, total: ops.length });
  }
  return ops.length;
}

/**
 * The funnel as the server has it by now, under what was typed since `sent`
 * went out. Nothing typed since: exactly the server's. A page changed on both
 * sides keeps this one and the version it was made over, so its next save is
 * refused and the merchant asked, not written over the other.
 */
export function mergeFunnel(sent: UiFunnel, shown: UiFunnel, stored: UiFunnel): UiFunnel {
  const mergeStep = (base: UiStep, mine: UiStep, theirs: UiStep): Merged<UiStep> => {
    const merged = mergeDraft(base, mine, theirs);
    if (!mergeDraft(base.tree, mine.tree, theirs.tree).clash) return { ...merged, value: { ...merged.value, draftVersion: theirs.draftVersion } };
    return { ...merged, value: { ...merged.value, draftVersion: mine.draftVersion } };
  };
  const steps = mergeList(sent.steps, shown.steps, stored.steps, (s) => s.key, mergeStep).value;
  const edges = mergeList(sent.edges, shown.edges, stored.edges, (e) => e.id, mergeDraft).value;
  const ids = new Set([...stored.steps, ...stored.edges].map((item) => item.id));
  const keys = new Set(steps.map((s) => s.key));
  return {
    ...stored,
    name: shown.name === sent.name ? stored.name : shown.name,
    // Deleted somewhere else and edited here: it is saved as a new one. A path needs both of its ends.
    steps: steps.map((s) => (s.id && !ids.has(s.id) ? { ...s, id: null, draftVersion: undefined } : s)),
    edges: edges
      .filter((e) => keys.has(e.fromStepKey) && keys.has(e.toStepKey))
      .map((e) => (e.serverId && !ids.has(e.serverId) ? { ...e, serverId: null } : e)),
  };
}

/**
 * Unfinished work kept from before (FunnelDraft.tsx), opened over the funnel as
 * it is now: steps and paths a save made after it was kept are the same ones,
 * and those deleted since are new again.
 */
export function draftOver(stored: UiFunnel, draft: UiFunnel): UiFunnel {
  const byKey = new Map(stored.steps.map((s) => [s.key, s.id]));
  const known = new Set(stored.edges.map((e) => e.serverId));
  const used = new Set(draft.edges.map((e) => e.serverId));
  return {
    ...stored,
    name: draft.name,
    steps: draft.steps.map((s) => {
      const id = byKey.get(s.key) ?? null;
      return s.id === id ? s : { ...s, id, draftVersion: undefined };
    }),
    edges: draft.edges.map((e) => {
      if (e.serverId && known.has(e.serverId)) return e;
      const twin = stored.edges.find((x) => !used.has(x.serverId) && x.fromStepKey === e.fromStepKey && x.toStepKey === e.toStepKey && x.condition === e.condition && (x.sourceElementId ?? null) === (e.sourceElementId ?? null));
      if (twin) used.add(twin.serverId);
      return twin ? { ...e, id: twin.id, serverId: twin.serverId } : { ...e, serverId: null };
    }),
  };
}

// ------------------------------------------------- create / duplicate flows --

export type StarterTemplateId = "blank" | "cod-single" | "blue-page" | "simple-page" | "single-product" | "cod-upsell" | "cod-bundle" | "upsell-downsell" | "lead-magnet";

export const STARTER_TEMPLATE_IDS: StarterTemplateId[] = ["blank", "cod-single", "blue-page", "simple-page", "single-product", "cod-upsell", "cod-bundle", "upsell-downsell", "lead-magnet"];

interface StarterStep {
  key: string;
  type: UiStepType;
  name: Record<Locale, string>;
  /** A different starting page than the step type's default (funnelPages.ts). */
  page?: StepPageVariant;
}

interface StarterEdge {
  from: string;
  to: string;
  condition: UiEdgeCondition;
  priority?: number;
}

const N = (en: string, ar: string) => ({ en, ar });

const STARTERS: Record<StarterTemplateId, { steps: StarterStep[]; edges: StarterEdge[] }> = {
  blank: {
    steps: [
      { key: "landing", type: "landing", name: N("Landing page", "صفحة الهبوط") },
      { key: "checkout", type: "checkout", name: N("Checkout", "الدفع") },
      { key: "thank-you", type: "thank_you", name: N("Thank you", "شكرًا لطلبك") },
    ],
    edges: [
      { from: "landing", to: "checkout", condition: "always" },
      { from: "checkout", to: "thank-you", condition: "completed_checkout" },
    ],
  },
  "cod-single": {
    steps: [
      { key: "sales", type: "sales", name: N("Sales page", "صفحة البيع") },
      { key: "checkout", type: "checkout", name: N("Cash on delivery checkout", "الدفع عند الاستلام") },
      { key: "thank-you", type: "thank_you", name: N("Thank you", "شكرًا لطلبك") },
    ],
    edges: [
      { from: "sales", to: "checkout", condition: "always" },
      { from: "checkout", to: "thank-you", condition: "completed_checkout" },
    ],
  },
  // One product on the dark blue landing of the store template "Services".
  "blue-page": {
    steps: [
      { key: "landing", type: "landing", name: N("Landing page", "صفحة الهبوط"), page: "blue" },
      { key: "checkout", type: "checkout", name: N("Cash on delivery checkout", "الدفع عند الاستلام") },
      { key: "thank-you", type: "thank_you", name: N("Thank you", "شكرًا لطلبك") },
    ],
    edges: [
      { from: "landing", to: "checkout", condition: "always" },
      { from: "checkout", to: "thank-you", condition: "completed_checkout" },
    ],
  },
  // The page these funnels started with before the one-product page: one column, mostly words.
  "simple-page": {
    steps: [
      { key: "landing", type: "landing", name: N("Landing page", "صفحة الهبوط"), page: "simple" },
      { key: "checkout", type: "checkout", name: N("Cash on delivery checkout", "الدفع عند الاستلام") },
      { key: "thank-you", type: "thank_you", name: N("Thank you", "شكرًا لطلبك") },
    ],
    edges: [
      { from: "landing", to: "checkout", condition: "always" },
      { from: "checkout", to: "thank-you", condition: "completed_checkout" },
    ],
  },
  // One product sold on a full page: the one-product page of the store template
  // of the same name, with the order form on the page itself. An order placed
  // there goes straight to the thank-you page; the page's buttons, which carry
  // no link, lead to the checkout step, where the same form stands alone.
  "single-product": {
    steps: [
      { key: "sales", type: "sales", name: N("Sales page", "صفحة البيع"), page: "single-product" },
      { key: "checkout", type: "checkout", name: N("Cash on delivery checkout", "الدفع عند الاستلام") },
      { key: "thank-you", type: "thank_you", name: N("Thank you", "شكرًا لطلبك") },
    ],
    edges: [
      { from: "sales", to: "thank-you", condition: "completed_checkout", priority: 1 },
      { from: "sales", to: "checkout", condition: "always" },
      { from: "checkout", to: "thank-you", condition: "completed_checkout" },
    ],
  },
  // Egyptian COD: one product, a cash-on-delivery checkout, then a one-click
  // extra offer. Accepting and declining both end on the thank-you page. The
  // upsell's offer is picked in the editor — publish is blocked until it is.
  "cod-upsell": {
    steps: [
      { key: "product", type: "landing", name: N("Product page", "صفحة المنتج") },
      { key: "checkout", type: "checkout", name: N("Cash on delivery checkout", "الدفع عند الاستلام") },
      { key: "upsell", type: "upsell", name: N("One-click extra offer", "عرض إضافي بنقرة") },
      { key: "thank-you", type: "thank_you", name: N("Thank you", "شكرًا لطلبك") },
    ],
    edges: [
      { from: "product", to: "checkout", condition: "always" },
      { from: "checkout", to: "upsell", condition: "completed_checkout" },
      { from: "upsell", to: "thank-you", condition: "accepted_offer", priority: 1 },
      { from: "upsell", to: "thank-you", condition: "declined_offer" },
    ],
  },
  // Egyptian COD bundle: a landing page that sells a bundle (a product grid the
  // merchant points at the bundle's products), then checkout and thank-you.
  "cod-bundle": {
    steps: [
      { key: "bundle", type: "landing", name: N("Bundle page", "صفحة الباقة"), page: "bundle" },
      { key: "checkout", type: "checkout", name: N("Cash on delivery checkout", "الدفع عند الاستلام") },
      { key: "thank-you", type: "thank_you", name: N("Thank you", "شكرًا لطلبك") },
    ],
    edges: [
      { from: "bundle", to: "checkout", condition: "always" },
      { from: "checkout", to: "thank-you", condition: "completed_checkout" },
    ],
  },
  "upsell-downsell": {
    steps: [
      { key: "landing", type: "landing", name: N("Landing page", "صفحة الهبوط") },
      { key: "checkout", type: "checkout", name: N("Checkout", "الدفع") },
      { key: "upsell", type: "upsell", name: N("Upsell", "عرض بعد الشراء") },
      { key: "downsell", type: "downsell", name: N("Downsell", "عرض بديل") },
      { key: "thank-you", type: "thank_you", name: N("Thank you", "شكرًا لطلبك") },
    ],
    edges: [
      { from: "landing", to: "checkout", condition: "always" },
      { from: "checkout", to: "upsell", condition: "completed_checkout" },
      { from: "upsell", to: "thank-you", condition: "accepted_offer", priority: 1 },
      { from: "upsell", to: "downsell", condition: "declined_offer" },
      { from: "downsell", to: "thank-you", condition: "always" },
    ],
  },
  "lead-magnet": {
    steps: [
      { key: "opt-in", type: "opt_in", name: N("Opt-in", "تسجيل البيانات") },
      { key: "thank-you", type: "thank_you", name: N("Thank you + offer", "شكراً + عرض") },
    ],
    edges: [{ from: "opt-in", to: "thank-you", condition: "always" }],
  },
};

export interface StarterPlan {
  steps: Array<{ key: string; type: UiStepType; name: string; tree: PageTree; x: number; y: number }>;
  edges: Array<{ from: string; to: string; condition: UiEdgeCondition; priority: number }>;
}

/**
 * A starter as plain data: the steps it creates (with their starting pages and
 * a tidy canvas position) and its edges. Used by create-from-starter, by the
 * editor's "start from a template" on an empty funnel, and by the tests that
 * hold every starter to the backend's publish rules.
 */
export function starterPlan(templateId: StarterTemplateId, locale: Locale): StarterPlan {
  const starter = STARTERS[templateId];
  const edges = starter.edges.map((e) => ({ from: e.from, to: e.to, condition: e.condition, priority: e.priority ?? 0 }));
  const positions = layoutFlow(
    starter.steps.map((s) => s.key),
    edges.map((e) => ({ fromStepKey: e.from, toStepKey: e.to, condition: e.condition, priority: e.priority }))
  );
  return {
    steps: starter.steps.map((s, i) => ({
      key: s.key,
      type: s.type,
      name: s.name[locale],
      tree: stepPageTree(s.type, locale, s.page),
      ...(positions.get(s.key) ?? { x: 40 + i * CARD_GAP_X, y: 120 }),
    })),
    edges,
  };
}

/** Create a funnel, then its starter steps and edges (sequential). If a later call fails it throws with `partialFunnelId` attached. */
export async function createFunnelFromStarter(
  workspaceId: string,
  name: string,
  templateId: StarterTemplateId,
  locale: Locale,
  /** The funnel's link, when the merchant chose one (otherwise made from the name). */
  subdomain?: string
): Promise<FunnelDto> {
  const funnel = await funnelsCreate(apiClient, workspaceId, subdomain ? { name, subdomain } : { name });
  const plan = starterPlan(templateId, locale);
  try {
    for (const [i, s] of plan.steps.entries()) {
      await funnelsCreateStep(apiClient, workspaceId, funnel.id, {
        key: s.key,
        stepType: s.type,
        name: s.name,
        builderData: s.tree,
        seo: { [CANVAS_KEY]: { x: s.x, y: s.y, order: i } },
      });
    }
    for (const e of plan.edges) {
      await funnelsCreateEdge(apiClient, workspaceId, funnel.id, {
        fromStepKey: e.from,
        toStepKey: e.to,
        condition: { type: e.condition },
        priority: e.priority,
      });
    }
  } catch (err) {
    throw Object.assign(err instanceof Error ? err : new Error(String(err)), { partialFunnelId: funnel.id });
  }
  return funnel;
}

/**
 * Client-side duplicate (no backend endpoint): create funnel, copy every step
 * (including its builderData tree and seo), then every edge. If a step's offer
 * is no longer active the copy is created without it rather than failing.
 */
export async function duplicateFunnel(workspaceId: string, sourceId: string, copyName: (name: string) => string): Promise<FunnelDto> {
  const src = await funnelsGet(apiClient, workspaceId, sourceId);
  const copy = await funnelsCreate(apiClient, workspaceId, { name: copyName(src.funnel.name).slice(0, 200) });
  try {
    for (const s of src.steps) {
      const payload = { key: s.key, stepType: s.stepType, name: s.name, builderData: s.builderData, seo: s.seo ?? {} };
      const offers = {
        ...(s.offerId ? { offerId: s.offerId } : {}),
        ...(s.bumpOfferId ? { bumpOfferId: s.bumpOfferId } : {}),
      };
      try {
        await funnelsCreateStep(apiClient, workspaceId, copy.id, { ...payload, ...offers });
      } catch (err) {
        if ((s.offerId || s.bumpOfferId) && err instanceof ApiError && err.status === 422) {
          await funnelsCreateStep(apiClient, workspaceId, copy.id, payload);
        } else {
          throw err;
        }
      }
    }
    // Server lists edges priority DESC; recreate in that order.
    for (const e of src.edges) {
      await funnelsCreateEdge(apiClient, workspaceId, copy.id, {
        fromStepKey: e.fromStepKey,
        toStepKey: e.toStepKey,
        condition: e.condition,
        priority: e.priority,
      });
    }
  } catch (err) {
    throw Object.assign(err instanceof Error ? err : new Error(String(err)), { partialFunnelId: copy.id });
  }
  return copy;
}
