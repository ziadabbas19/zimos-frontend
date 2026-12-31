import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  UpdateWebsitePagePayload,
  CreateWebsitePagePayload,
  PageSection,
  PageTree,
  PublishProblem,
  WebsiteDetail,
  WebsitePage,
  WebsiteRevision,
} from "@store-builder/api-client";
import { websiteLookDraftSave } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { STORE_COPIES_ENABLED } from "@/lib/features";
import { useAsync } from "@/lib/useAsync";
import { useSaveThemeSettings } from "@/lib/themeSettingsSave";
import { ApiError, getErrorMessage, getFieldErrors } from "@/lib/errors";
import { useWorkspace } from "@/context/WorkspaceContext";
import { createStarterSections, normalizeTree } from "../blocks";
import { withOwnHtmlBlocks } from "../canvasTools";
import { copyPath } from "../pageAddress";
import { useEditHistory } from "../editHistory";
import { editorUi, useEditorLocale } from "../editorLocale";
import {
  lookToWorkspacePatch,
  readStoreLook,
  sameAppearance,
  sameLook,
  sameShellParts,
  themeSettingsSize,
  type StoreLook,
} from "../storeLook";
import { THEME_SETTINGS_MAX_CHARS } from "../storeShell";
import { isCodeClashed, isCodeWaiting, leaveWaitingCode, storeWaitingCode, useCodeClashed, useCodeWaiting } from "../waitingCode";
import { lookDraftOf, ownLookPatch, wholeLookDraft, withLookDraft } from "./lookDraft";
import { mergeDraft } from "./mergeDraft";
import { useAutosave, type SaveState } from "./useAutosave";

/**
 * The editor's document: the website and its pages, the open page's tree with
 * undo / redo, the store look, and how each of them is saved.
 *
 * Two things are edited here and they are saved differently:
 *
 *  - the PAGE (its sections, named styles and page product) is a draft in the
 *    backend. It saves by itself shortly after the last change (useAutosave)
 *    through the same PATCH the old Save button made — `draftData` and nothing
 *    else. The rest of the tree (`version`, `globalStyles`) is carried through
 *    verbatim: dropping keys this editor can't edit would destroy template data.
 *  - the LOOK (theme, colours, logo, header, footer, announcement bar) is
 *    live the moment the workspace PATCH takes it. So it waits as a draft of
 *    its own on the website (lookDraft.ts), saved by itself like the page, and
 *    `saveLook` puts it live with the publish. An API without that draft
 *    (`draftsLook` false) keeps the old way: the merchant saves the look.
 *
 * Both drafts are saved whole, so one open in another tab, or changed by an
 * assistant, could put its old copy back over the newer one. Each save names
 * the version it was made over and the server refuses it when a newer one is
 * there. Nothing more is sent then until the merchant chooses (`changed`):
 * the newer one, with an undo back to theirs, or theirs over it. Coming back
 * to the tab with nothing unsaved takes the newer one by itself (`catchUp`).
 *
 * Undo / redo steps through `{ sections, look }` exactly as before; named
 * styles and the page product stay outside it.
 */

/** Everything in the tree the editor doesn't lay out, preserved across a save. */
export type TreeMeta = Omit<PageTree, "sections">;

/** What undo/redo steps through: the open page's sections and the store look. */
export interface EditorDoc {
  sections: PageSection[];
  look: StoreLook;
}

export type PublishResult =
  | { ok: true; revision: WebsiteRevision }
  /** The draft could not be stored first, so nothing was published. */
  | { ok: false; reason: "save" }
  /** The draft was changed somewhere else and the merchant has not chosen yet: nothing was published. */
  | { ok: false; reason: "changed" }
  /** The server refused: its list of problems (one per offending page), or one message. */
  | { ok: false; reason: "refused"; problems: PublishProblem[]; error: string | null };

const NO_PAGES: WebsitePage[] = [];

/** What has a newer version on the server than the one edited here. */
interface ChangedElsewhere {
  page: boolean;
  look: boolean;
}

const isNewerThere = (err: unknown, code: string) => err instanceof ApiError && err.code === code;

/** The page's draft and the look's, said as one: the worse of the two. */
function bothStates(page: SaveState, look: SaveState): SaveState {
  for (const state of ["failed", "saving", "saved"] as const) if (page === state || look === state) return state;
  return "idle";
}

/**
 * The pre-publish check's 422 body. Its `details[]` is page-scoped
 * (`{ field, message, pageId?, path? }`) rather than the flat form-field shape
 * `getFieldErrors` expects, so it is unpacked here instead.
 */
export function publishProblemsOf(err: unknown): PublishProblem[] {
  if (!(err instanceof ApiError) || err.status !== 422) return [];
  const body = err.details as { error?: { details?: unknown } } | undefined;
  const details = body?.error?.details;
  if (!Array.isArray(details)) return [];
  return (details as PublishProblem[]).filter((d) => d && typeof d.message === "string");
}

/** Which page the editor opens by default, and falls back to after a delete. */
export function pickEditablePage(pages: WebsitePage[]): WebsitePage | null {
  if (pages.length === 0) return null;
  return pages.find((p) => p.pageType === "home") ?? pages.find((p) => p.path === "/") ?? pages[0];
}

/** `startPageId`: the page to open on, when the address names one; else the home page. */
export function useEditorDocument(workspaceId: string, websiteId: string, startPageId: string | null = null) {
  const { currentWorkspace, applySavedWorkspace } = useWorkspace();
  const saveThemeSettings = useSaveThemeSettings();
  const locale = useEditorLocale();
  const ui = editorUi(locale);

  const site = useAsync(() => apiClient.getWebsite(workspaceId, websiteId), [workspaceId, websiteId]);
  const pages = site.data?.pages ?? NO_PAGES;
  const website = site.data?.website ?? null;
  const draftsLook = website !== null && website.lookDraft !== undefined;
  // A site shoppers are not served keeps a look of its own (kept copies, gallery/StoreCopies.tsx).
  const keepsWholeLook = STORE_COPIES_ENABLED && website !== null && website.status !== "published";

  // Which page is open. Adjusted during render (below) whenever it no longer
  // names a real page — on first load, and after the open page is deleted.
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  if (pages.length > 0 && !pages.some((p) => p.id === selectedPageId)) {
    const asked = selectedPageId === null ? pages.find((p) => p.id === startPageId) : undefined;
    setSelectedPageId((asked ?? pickEditablePage(pages)!).id);
  }
  const page = pages.find((p) => p.id === selectedPageId) ?? null;

  // Editing state, with undo/redo. `baseline` / `lookBaseline` are what was
  // last loaded or saved — the dirty checks compare against them rather than
  // tracking every mutation.
  const history = useEditHistory<EditorDoc>({ sections: [], look: readStoreLook(null) });
  const { set: historySet, reset: historyReset, rewrite: historyRewrite, undo, redo } = history;
  const { sections, look } = history.value;
  const [baseline, setBaseline] = useState<string>("[]");
  // The rest of the tree (named styles, the page product) is saved with the page too.
  const [metaBaseline, setMetaBaseline] = useState<string>("{}");
  const [lookBaseline, setLookBaseline] = useState<StoreLook>(() => readStoreLook(null));
  const [treeMeta, setTreeMeta] = useState<TreeMeta>({ version: 1 });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lookError, setLookError] = useState<string | null>(null);
  const [savingLook, setSavingLook] = useState(false);
  /** The look as its draft was last stored (or opened), as JSON. */
  const [lookStored, setLookStored] = useState<string>("");
  /** Which stored draft each of the two was made over; undefined: the next save goes in whatever is there. */
  const [pageVersion, setPageVersion] = useState<string | undefined>(undefined);
  const [lookVersion, setLookVersion] = useState<string | undefined>(undefined);
  const [changed, setChanged] = useState<ChangedElsewhere>({ page: false, look: false });
  /** How many times the look was saved in this visit (the first-run steps tick "brand it" on the first). */
  const [lookSaves, setLookSaves] = useState(0);

  // Seed the editing state from the loaded page and the workspace's look,
  // adjusting state during render (React's documented pattern for "reset state
  // when a prop changes") rather than in an effect, which would render once
  // with the previous page's tree.
  //
  // Keyed on the page / workspace id we last seeded from, NOT on the objects: a
  // save swaps fresh ones in, and re-seeding on that would wipe the merchant's
  // current selection (and undo history) every time the draft saves.
  const [seededPageId, setSeededPageId] = useState<string | null>(null);
  const [seededLookFor, setSeededLookFor] = useState<string | null>(null);
  // Seeded again once the site arrives: its look draft goes over what is live.
  const lookFor = currentWorkspace ? `${currentWorkspace.id}:${website?.id ?? ""}` : null;
  const needLook = lookFor !== null && lookFor !== seededLookFor;
  const needPage = page !== null && page.id !== seededPageId;
  if (needLook || needPage) {
    let nextSections = sections;
    let nextLook = look;
    if (needLook) {
      nextLook = withLookDraft(currentWorkspace, website?.lookDraft);
      setSeededLookFor(lookFor);
      setLookBaseline(readStoreLook(currentWorkspace));
      setLookStored(JSON.stringify(nextLook));
      setLookVersion(website?.lookDraftVersion);
      setChanged((now) => ({ ...now, look: false }));
    }
    if (needPage) {
      const { sections: loaded, ...meta } = normalizeTree(page.draftData);
      nextSections = loaded;
      setSeededPageId(page.id);
      setTreeMeta(meta);
      setMetaBaseline(JSON.stringify(meta));
      setBaseline(JSON.stringify(loaded));
      setPageVersion(page.draftVersion);
      setChanged((now) => ({ ...now, page: false }));
      setSaveError(null);
    }
    historyReset({ sections: nextSections, look: nextLook });
  }

  const sectionsJson = useMemo(() => JSON.stringify(sections), [sections]);
  const metaJson = useMemo(() => JSON.stringify(treeMeta), [treeMeta]);
  const pageDirty = sectionsJson !== baseline || metaJson !== metaBaseline;
  /** The look differs from the live one. */
  const lookDirty = !sameLook(look, lookBaseline);
  const lookJson = useMemo(() => JSON.stringify(look), [look]);
  const lookUnstored = draftsLook && lookJson !== lookStored;
  /** Only the Store look panel's own fields. */
  const appearanceDirty = !sameAppearance(look, lookBaseline);
  /** The announcement bar, header or footer have unsaved changes the preview should show. */
  const shellDirty = !sameShellParts(look, lookBaseline);
  /** How much of the API's themeSettings allowance a save would use (1 = full). */
  const themeSettings = currentWorkspace?.themeSettings;
  const settingsUsage = useMemo(
    () => themeSettingsSize(themeSettings, look) / THEME_SETTINGS_MAX_CHARS,
    [themeSettings, look]
  );

  // What a save needs, as it is NOW: a save that starts from a timer or a
  // shortcut must send the newest tree, not the one of the render that armed it.
  const live = useRef({
    page,
    sections,
    treeMeta,
    look,
    lookJson,
    lookBaseline,
    draftsLook,
    sectionsJson,
    metaJson,
    detail: site.data,
    settingsUsage,
    saveThemeSettings,
    tooLarge: ui.shellTooLarge,
  });
  // The baselines are also written the moment a save answers (below), so the
  // very next "is there anything left to save?" is right without waiting for a render.
  const baselineRef = useRef(baseline);
  const metaBaselineRef = useRef(metaBaseline);
  const lookStoredRef = useRef(lookStored);
  const pageVersionRef = useRef(pageVersion);
  const lookVersionRef = useRef(lookVersion);
  const changedRef = useRef(changed);
  useEffect(() => {
    live.current = {
      page,
      sections,
      treeMeta,
      look,
      lookJson,
      lookBaseline,
      draftsLook,
      sectionsJson,
      metaJson,
      detail: site.data,
      settingsUsage,
      saveThemeSettings,
      tooLarge: ui.shellTooLarge,
    };
    baselineRef.current = baseline;
    metaBaselineRef.current = metaBaseline;
    lookStoredRef.current = lookStored;
    pageVersionRef.current = pageVersion;
    lookVersionRef.current = lookVersion;
    changedRef.current = changed;
  });

  const setSiteData = site.setData;
  const patchSite = useCallback(
    (change: (detail: WebsiteDetail) => WebsiteDetail) => {
      const loaded = live.current.detail;
      if (!loaded) return;
      setSiteData((prev) => change(prev ?? loaded));
    },
    [setSiteData]
  );

  const isPageDirty = useCallback(
    () => live.current.sectionsJson !== baselineRef.current || live.current.metaJson !== metaBaselineRef.current,
    []
  );

  /** The page's stored draft, as text and version: what is dirty and what the next save is made over. */
  const rebasePage = useCallback((sectionsText: string, metaText: string, version: string | undefined) => {
    baselineRef.current = sectionsText;
    metaBaselineRef.current = metaText;
    pageVersionRef.current = version;
    setBaseline(sectionsText);
    setMetaBaseline(metaText);
    setPageVersion(version);
  }, []);

  const rebaseLook = useCallback((lookText: string, version: string | undefined) => {
    lookStoredRef.current = lookText;
    lookVersionRef.current = version;
    setLookStored(lookText);
    setLookVersion(version);
  }, []);

  const markChanged = useCallback((which: Partial<ChangedElsewhere>) => {
    changedRef.current = { ...changedRef.current, ...which };
    setChanged(changedRef.current);
  }, []);

  /** A publish on its way: it may write in the open page, so a save waits for it rather than be refused as an older one. */
  const publishing = useRef<Promise<unknown> | null>(null);

  /** The same PATCH the Save button made: `{ draftData }` for the open page. Resolves to whether it was stored. */
  const savePage = useCallback(async (): Promise<boolean> => {
    if (publishing.current) await publishing.current;
    const now = live.current;
    const target = now.page;
    if (!target) return true;
    if (changedRef.current.page) return false;
    const over = pageVersionRef.current;
    const sentMeta = now.treeMeta;
    const tree: PageTree = { ...sentMeta, sections: now.sections };
    try {
      const updated = await apiClient.updateWebsitePage(workspaceId, websiteId, target.id, { draftData: tree, ...(over ? { draftVersion: over } : {}) });
      patchSite((detail) => ({ ...detail, pages: detail.pages.map((p) => (p.id === updated.id ? updated : p)) }));
      // Another page is open by now: its state is not this save's to touch.
      if (live.current.page?.id !== target.id) return true;
      // Re-baseline off what the server stored, not off what we sent.
      const { sections: saved, ...savedMeta } = normalizeTree(updated.draftData);
      rebasePage(JSON.stringify(saved), JSON.stringify(savedMeta), updated.draftVersion);
      // Named styles or the page product changed while the save was away: keep the newer ones, they save next.
      if (live.current.treeMeta === sentMeta) setTreeMeta(savedMeta);
      setSaveError(null);
      return true;
    } catch (err) {
      if (live.current.page?.id !== target.id) return true;
      if (isNewerThere(err, "PAGE_CHANGED")) {
        // What is stored is not what was loaded here: undoing back to that is a change to save too.
        rebasePage("", "", over);
        markChanged({ page: true });
        return false;
      }
      // A malformed tree comes back as a 422 whose details name the node path
      // (e.g. "data.sections[1].rows"); surface that instead of a bare message.
      const fields = getFieldErrors(err);
      const detail = Object.entries(fields)
        .filter(([key]) => key.includes("["))
        .map(([key, message]) => `${key}: ${message}`)[0];
      setSaveError(detail ?? getErrorMessage(err));
      return false;
    }
  }, [workspaceId, websiteId, patchSite, rebasePage, markChanged]);

  const autosave = useAutosave({
    signature: `${sectionsJson}|${metaJson}`,
    dirty: pageDirty,
    isDirty: isPageDirty,
    save: savePage,
    scope: seededPageId,
  });

  const isLookUnstored = useCallback(() => live.current.draftsLook && live.current.lookJson !== lookStoredRef.current, []);

  /** Keeps the look as it is now with the site; back to the live look, the draft is emptied. */
  const storeLookDraft = useCallback(async (): Promise<boolean> => {
    if (changedRef.current.look) return false;
    const { look: storing, lookJson: json, lookBaseline: base, detail: known } = live.current;
    // A publish or a going back can empty the draft on the server: that one is known from the site, not from a save here.
    const over = known?.website.lookDraft === null && lookVersionRef.current ? known.website.lookDraftVersion : lookVersionRef.current;
    try {
      const draft = keepsWholeLook ? wholeLookDraft(storing) : sameLook(storing, base) ? null : lookDraftOf(storing, base);
      const saved = await websiteLookDraftSave(apiClient, workspaceId, websiteId, draft, over);
      patchSite((detail) => ({ ...detail, website: { ...detail.website, lookDraft: saved.lookDraft ?? null, lookDraftVersion: saved.lookDraftVersion } }));
      rebaseLook(json, saved.lookDraftVersion);
      setLookError(null);
      return true;
    } catch (err) {
      if (isNewerThere(err, "LOOK_DRAFT_CHANGED")) {
        rebaseLook("", over);
        markChanged({ look: true });
        return false;
      }
      setLookError(getErrorMessage(err));
      return false;
    }
  }, [workspaceId, websiteId, patchSite, keepsWholeLook, rebaseLook, markChanged]);

  const lookAutosave = useAutosave({
    signature: lookJson,
    dirty: lookUnstored,
    isDirty: isLookUnstored,
    save: storeLookDraft,
    scope: draftsLook ? websiteId : null,
  });

  const flushPage = autosave.flush;
  const flushLook = lookAutosave.flush;
  const codeWaiting = useCodeWaiting();
  const codeClashed = useCodeClashed();
  useEffect(() => leaveWaitingCode, []);
  /**
   * Stores everything: the code of the "HTML code" sections, the page, the look.
   * Again while something was changed meanwhile, since what follows a flush
   * (another page, a publish) takes the place of what is on the canvas.
   */
  const flush = useCallback(async (): Promise<boolean> => {
    for (let turn = 0; turn < 5; turn++) {
      if (!(await storeWaitingCode())) return false;
      const [page, look] = await Promise.all([flushPage(), flushLook()]);
      if (!page || !look) return false;
      if (!isPageDirty() && !isLookUnstored() && !isCodeWaiting()) return true;
    }
    return true;
  }, [flushPage, flushLook, isPageDirty, isLookUnstored]);

  /** Puts a newer stored draft on the canvas, as one undo step: undoing it is the merchant's own way back. */
  const takePage = useCallback(
    (fresh: WebsitePage) => {
      const { sections: loaded, ...meta } = normalizeTree(fresh.draftData);
      const [text, metaText] = [JSON.stringify(loaded), JSON.stringify(meta)];
      // At once, not with the next render: a save that starts in between must not send the old tree over this one.
      live.current = { ...live.current, sections: loaded, treeMeta: meta, sectionsJson: text, metaJson: metaText };
      rebasePage(text, metaText, fresh.draftVersion);
      setTreeMeta(meta);
      setSaveError(null);
      markChanged({ page: false });
      historySet((doc) => ({ ...doc, sections: loaded }));
    },
    [historySet, rebasePage, markChanged]
  );

  /** The same for the look, over the store's live look as it is by now. */
  const takeLook = useCallback(
    async (fresh: WebsiteDetail["website"]) => {
      const store = (await apiClient.listWorkspaces()).find((w) => w.id === workspaceId) ?? null;
      const next = withLookDraft(store, fresh.lookDraft);
      const text = JSON.stringify(next);
      live.current = { ...live.current, look: next, lookJson: text };
      if (store) applySavedWorkspace(store);
      setLookBaseline(readStoreLook(store));
      rebaseLook(text, fresh.lookDraftVersion);
      setLookError(null);
      markChanged({ look: false });
      historySet((doc) => (JSON.stringify(doc.look) === text ? doc : { ...doc, look: next }));
    },
    [workspaceId, applySavedWorkspace, historySet, rebaseLook, markChanged]
  );

  /** "Show the newer version" of what was changed somewhere else. Throws when it can't be read: nothing moves then. */
  const takeNewer = useCallback(async () => {
    const fresh = await apiClient.getWebsite(workspaceId, websiteId);
    const { page: pageMoved, look: lookMoved } = changedRef.current;
    if (lookMoved) await takeLook(fresh.website);
    setSiteData(fresh);
    const open = fresh.pages.find((p) => p.id === live.current.page?.id);
    // Deleted there: the render-time check above opens the home page instead.
    if (pageMoved && open) takePage(open);
  }, [workspaceId, websiteId, setSiteData, takePage, takeLook]);

  /** "Keep mine": what is on the canvas goes over the newer one. */
  const keepMine = useCallback(async (): Promise<boolean> => {
    const { page: pageMoved, look: lookMoved } = changedRef.current;
    if (pageMoved) rebasePage("", "", undefined);
    if (lookMoved) rebaseLook("", undefined);
    markChanged({ page: false, look: false });
    return flush();
  }, [rebasePage, rebaseLook, markChanged, flush]);

  // Back in this tab, from another one or from an assistant: with nothing unsaved here, what was changed there is
  // taken by itself. Not when anything was saved or typed while it was being read: that is newer than the answer.
  const catchUp = useCallback(async () => {
    const before = live.current.detail;
    const settled = () =>
      live.current.detail === before && !isPageDirty() && !isLookUnstored() && !changedRef.current.page && !changedRef.current.look;
    if (!before || !pageVersionRef.current || !settled()) return;
    const fresh = await apiClient.getWebsite(workspaceId, websiteId).catch(() => null);
    if (!fresh || !settled()) return;
    setSiteData(fresh);
    const open = fresh.pages.find((p) => p.id === live.current.page?.id);
    if (open && open.draftVersion !== pageVersionRef.current) takePage(open);
    if (live.current.draftsLook && fresh.website.lookDraftVersion !== lookVersionRef.current) await takeLook(fresh.website).catch(() => undefined);
  }, [workspaceId, websiteId, setSiteData, isPageDirty, isLookUnstored, takePage, takeLook]);
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState === "visible") void catchUp();
    };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [catchUp]);

  /**
   * Saves the look to the workspace. It goes LIVE with this call — which is
   * why nothing calls it but the publish and, on an API that keeps no look
   * draft, the merchant's own "save the look".
   */
  const saveLook = useCallback(async (): Promise<boolean> => {
    const now = live.current;
    // The API refuses a themeSettings blob over ~5KB with a bare 422; say why
    // before sending it, while the merchant can still trim a link or two.
    if (now.settingsUsage > 1) {
      setLookError(now.tooLarge);
      return false;
    }
    const saving = now.look;
    setSavingLook(true);
    setLookError(null);
    try {
      await now.saveThemeSettings((current) => (keepsWholeLook ? lookToWorkspacePatch(current, saving) : ownLookPatch(current, saving, now.lookBaseline)));
      setLookBaseline(saving);
      setLookSaves((n) => n + 1);
      if (now.draftsLook) {
        // Live now, so nothing waits. A draft left behind by a failure here says the same as the store.
        const emptied = await websiteLookDraftSave(apiClient, workspaceId, websiteId, null).catch(() => null);
        patchSite((detail) => ({ ...detail, website: { ...detail.website, lookDraft: null, ...(emptied ? { lookDraftVersion: emptied.lookDraftVersion } : {}) } }));
        rebaseLook(now.lookJson, emptied ? emptied.lookDraftVersion : lookVersionRef.current);
      }
      return true;
    } catch (err) {
      setLookError(getErrorMessage(err));
      return false;
    } finally {
      setSavingLook(false);
    }
  }, [workspaceId, websiteId, patchSite, keepsWholeLook, rebaseLook]);

  /** One tree edit; pass a `key` to fold a burst (typing in one section) into one undo step. */
  const setSections = useCallback(
    (update: (prev: PageSection[]) => PageSection[], key?: string) => {
      // An update that changes nothing (a drop in place) records no undo step.
      historySet((doc) => {
        const next = update(doc.sections);
        return next === doc.sections ? doc : { ...doc, sections: next };
      }, key);
    },
    [historySet]
  );

  const updateLook = useCallback(
    (next: StoreLook, key?: string) => {
      historySet((doc) => ({ ...doc, look: next }), key);
    },
    [historySet]
  );

  /** Puts the look back to what is saved — one more undo step, so it can itself be taken back. */
  const revertLook = useCallback(() => {
    setLookError(null);
    historySet((doc) => ({ ...doc, look: lookBaseline }));
  }, [historySet, lookBaseline]);

  const createPage = useCallback(
    async (payload: CreateWebsitePagePayload): Promise<WebsitePage> => {
      // A new page starts from a few placeholder sections rather than empty. The
      // create call validates `draftData` exactly like a save, so it goes in the
      // same request and the page opens saved, with nothing pending.
      const created = await apiClient.createPage(workspaceId, websiteId, {
        ...payload,
        draftData: payload.draftData ?? { version: 1, sections: createStarterSections(payload.title, locale) },
      });
      patchSite((detail) => ({ ...detail, pages: [...detail.pages, created] }));
      // Open it straight away — the canvas re-seeds off the new id.
      setSelectedPageId(created.id);
      return created;
    },
    [workspaceId, websiteId, locale, patchSite]
  );

  const deletePage = useCallback(
    async (target: WebsitePage): Promise<boolean> => {
      // The backend deletes any page, home included; this is the real guard, not
      // just the disabled button in the page list.
      if (target.pageType === "home") return false;
      await apiClient.deletePage(workspaceId, websiteId, target.id);
      // If that was the open page, the render-time check above reselects home.
      patchSite((detail) => ({ ...detail, pages: detail.pages.filter((p) => p.id !== target.id) }));
      return true;
    },
    [workspaceId, websiteId, patchSite]
  );

  /** A page's name, address, menu places or search words: saved at once, not part of the undo history. */
  const savePageDetails = useCallback(
    async (pageId: string, patch: UpdateWebsitePagePayload): Promise<WebsitePage> => {
      const saved = await apiClient.updateWebsitePage(workspaceId, websiteId, pageId, patch);
      patchSite((detail) => ({ ...detail, pages: detail.pages.map((p) => (p.id === saved.id ? saved : p)) }));
      return saved;
    },
    [workspaceId, websiteId, patchSite]
  );

  /** A copy of a page, from what the server holds, opened straight away. */
  const duplicatePage = useCallback(
    async (source: WebsitePage, copyWord: string): Promise<WebsitePage> => {
      const fresh = await apiClient.getWebsitePage(workspaceId, websiteId, source.id);
      const taken = (live.current.detail?.pages ?? []).map((p) => p.path);
      const created = await apiClient.createPage(workspaceId, websiteId, {
        title: `${source.title} (${copyWord})`.slice(0, 200),
        path: copyPath(source.path, taken),
        pageType: source.pageType === "home" ? "custom" : source.pageType,
        draftData: fresh.draftData ? withOwnHtmlBlocks(fresh.draftData) : { version: 1, sections: [] },
        seo: source.seo,
      });
      patchSite((detail) => ({ ...detail, pages: [...detail.pages, created] }));
      setSelectedPageId(created.id);
      return created;
    },
    [workspaceId, websiteId, patchSite]
  );

  /** The pages' order in the store's menus: shown at once, put back if the server refuses it. */
  const reorderPages = useCallback(
    async (orderedIds: readonly string[]) => {
      const before = new Map((live.current.detail?.pages ?? []).map((p) => [p.id, p.menuOrder ?? null]));
      const place = new Map(orderedIds.map((id, index) => [id, index]));
      const moved = orderedIds.filter((id) => before.get(id) !== place.get(id));
      patchSite((detail) => ({ ...detail, pages: detail.pages.map((p) => (place.has(p.id) ? { ...p, menuOrder: place.get(p.id) } : p)) }));
      try {
        await Promise.all(moved.map((id) => apiClient.updateWebsitePage(workspaceId, websiteId, id, { menuOrder: place.get(id) })));
      } catch (err) {
        patchSite((detail) => ({ ...detail, pages: detail.pages.map((p) => (before.has(p.id) ? { ...p, menuOrder: before.get(p.id) } : p)) }));
        throw err;
      }
    },
    [workspaceId, websiteId, patchSite]
  );

  /** A page's search settings: saved at once, live with the next publish (as before). */
  const saveSeo = useCallback(
    async (pageId: string, seo: Record<string, unknown>) => {
      const saved = await apiClient.updateWebsitePage(workspaceId, websiteId, pageId, { seo });
      patchSite((detail) => ({
        ...detail,
        pages: detail.pages.map((p) => (p.id === saved.id ? { ...p, seo: saved.seo } : p)),
      }));
    },
    [workspaceId, websiteId, patchSite]
  );

  /**
   * What a publish wrote in the open page (a countdown's hours became a date): put under what is on the canvas,
   * typed since or not, and in every undo step, or the next save would take the date out and start it over.
   */
  const takePublished = useCallback(
    (fresh: Pick<WebsitePage, "draftData" | "draftVersion">) => {
      const theirs = normalizeTree(fresh.draftData).sections;
      const before = new Map((JSON.parse(baselineRef.current || "[]") as PageSection[]).map((s) => [s.id, s]));
      const written = new Map(theirs.filter((s) => before.has(s.id) && JSON.stringify(before.get(s.id)) !== JSON.stringify(s)).map((s) => [s.id, s]));
      const withWritten = (list: PageSection[]) =>
        list.some((s) => written.has(s.id)) ? list.map((s) => (written.has(s.id) ? mergeDraft(before.get(s.id)!, s, written.get(s.id)!).value : s)) : list;
      const now = withWritten(live.current.sections);
      live.current = { ...live.current, sections: now, sectionsJson: JSON.stringify(now) };
      rebasePage(JSON.stringify(theirs), metaBaselineRef.current, fresh.draftVersion);
      historyRewrite((doc) => ({ ...doc, sections: withWritten(doc.sections) }));
    },
    [historyRewrite, rebasePage]
  );

  /**
   * Publishes the whole site. The server snapshots `draftData` as it is
   * stored, so whatever is still waiting to save goes out first — publishing
   * with unsaved edits would ship the previous content.
   */
  const publish = useCallback(async (): Promise<PublishResult> => {
    const stored = await flush();
    if (!stored) return { ok: false, reason: changedRef.current.page || changedRef.current.look || isCodeClashed() ? "changed" : "save" };
    let done: () => void = () => undefined;
    publishing.current = new Promise<void>((resolve) => (done = resolve));
    try {
      const { website: published, revision, pages: written = [] } = await apiClient.publishWebsite(workspaceId, websiteId);
      const drafts = new Map(written.map(({ id, draftData, draftVersion }) => [id, { draftData, draftVersion }]));
      const open = drafts.get(live.current.page?.id ?? "");
      if (open && open.draftVersion !== pageVersionRef.current) takePublished(open);
      // The server copies every draft into its live mirror; do the same here so
      // "what changed since the last publish" is right without a reload.
      patchSite((detail) => ({
        ...detail,
        // Not every API sends the look's draft back with the publish: what is known of it stays.
        website: { ...detail.website, ...published },
        publishedRevision: revision,
        pages: detail.pages.map((p) => {
          const now = { ...p, ...drafts.get(p.id) };
          return { ...now, publishedData: now.draftData, isLive: true };
        }),
      }));
      return { ok: true, revision };
    } catch (err) {
      // A 422 is the pre-publish check: it reports every problem at once, keyed
      // by page rather than by form field, so getFieldErrors can't flatten it.
      const problems = publishProblemsOf(err);
      return { ok: false, reason: "refused", problems, error: problems.length > 0 ? null : getErrorMessage(err) };
    } finally {
      publishing.current = null;
      done();
    }
  }, [workspaceId, websiteId, flush, patchSite, takePublished]);

  const refreshSite = site.refresh;
  /** After a rollback: what is live changed on the server, the drafts did not. */
  const reloadSite = useCallback(() => refreshSite({ silent: true }), [refreshSite]);

  return {
    site,
    website,
    pages,
    page,
    selectedPageId,
    /** Changes with every freshly opened page: the shell clears its selection on it. */
    seededPageId,
    openPage: setSelectedPageId,

    sections,
    look,
    lookBaseline,
    /** Another site is live: this one is a kept copy (gallery/StoreCopies.tsx). */
    isCopy: keepsWholeLook,
    treeMeta,
    setTreeMeta,
    setSections,
    updateLook,
    revertLook,
    undo,
    redo,
    canUndo: history.canUndo,
    canRedo: history.canRedo,

    pageDirty,
    lookDirty,
    /** The look waits as a draft and goes live with the publish; false: the merchant saves it. */
    draftsLook,
    /** Something would be lost by leaving now. */
    unsaved: pageDirty || codeWaiting || (draftsLook ? lookUnstored : lookDirty),
    appearanceDirty,
    shellDirty,
    settingsUsage,

    saveState: draftsLook ? bothStates(autosave.state, lookAutosave.state) : autosave.state,
    /** A newer version of the page or the look is stored: the merchant chooses (`takeNewer`, `keepMine`). */
    changedPage: changed.page,
    changedLook: changed.look,
    /** The same for the code of an "HTML code" section, which is chosen in its own field. */
    changedCode: codeClashed,
    takeNewer,
    keepMine,
    saveError: saveError ?? (draftsLook ? lookError : null),
    flush,
    saveLook,
    savingLook,
    lookError,
    lookSaves,

    createPage,
    deletePage,
    savePageDetails,
    duplicatePage,
    reorderPages,
    saveSeo,
    publish,
    reloadSite,
  };
}

export type EditorDocument = ReturnType<typeof useEditorDocument>;
