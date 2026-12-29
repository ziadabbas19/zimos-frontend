import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button } from "@store-builder/ui";
import type { CreateWebsitePagePayload, PageSection, WebsitePage } from "@store-builder/api-client";
import {
  IconClock,
  IconExternal,
  IconInspect,
  IconMoon,
  IconPlus,
  IconRefresh,
  IconSliders,
  IconSun,
  IconTheme,
  IconLanguage,
} from "@/components/icons";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLocale, useT } from "@/i18n/LocaleContext";
import { DataState } from "@/components/DataState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { MediaPicker } from "@/components/MediaPicker";
import { useToast } from "@/components/Toast";
import { BlockLibrarySheet } from "./BlockLibrary";
import { ChangedElsewhere } from "./shell/ChangedElsewhere";
import { accentOf, lookToPreview } from "./storeLook";
import { LayerList } from "./LayerList";
import { SectionInspector, type InspectorTab } from "./SectionInspector";
import { namedStylesOf } from "./ElementStylePanel";
import { StoreLookPanel, ThemePresetRow } from "./StoreLookPanel";
import { getErrorMessage } from "@/lib/errors";
import { storeLanguageOf, type StoreLanguage } from "@/lib/storeLanguage";
import { NewPageDialog } from "./NewPageDialog";
import { PageDetailsDialog } from "./PageDetailsDialog";
import { PageTabs, type PageManagement } from "./PageTabs";
import { deepTextOf, inlineTextIds, sectionHidden } from "./canvasTools";
import { ShellPanel } from "./ShellPanels";
import { sectionElements, sectionName, soleElementId, type BlockPreset } from "./blocks";
import { EditorLocaleContext, editorUi, useEditorLocale } from "./editorLocale";
import { MAX_MENU_LINKS, newLink, shellPartLabel, withShellSize, type ShellPart } from "./storeShell";
import { stepEdit, type CanvasEdit } from "@/lib/canvasDrag";
import { EditorScreenProvider, ShellPartFocusProvider, screenOf } from "./editorScreen";
import { StorePageList, storePageName, storePathOf, type StorePath } from "./StorePageList";
import { HEADER_ZONES, movePartBeside, withZonesOn, zonesOn, type HeaderZone } from "./xsShellLayout";
import { WornLookContext } from "./wornLook";
import { XS_ONLY } from "./xsBlocks";
import type { ColorMode } from "./storeThemes";
import { EditorCanvas } from "./shell/EditorCanvas";
import { EditorPageSettings } from "./shell/EditorPageSettings";
import { CanvasTips, EditorStage, GuideStrip, LookBar } from "./shell/EditorStage";
import type { FocusItem } from "./inspector/env";
import { DemoLanguageBar } from "./shell/DemoLanguageBar";
import { EditorToolbar, type EditorMenuItem, type SiteStatus } from "./shell/EditorToolbar";
import { EndPanel, LookIntro } from "./shell/EndPanel";
import { PageSwitcher } from "./shell/PageSwitcher";
import { PhoneDock, PhoneInspectorSheet, PhoneSheets } from "./shell/PhoneBars";
import { copyNameOf } from "../gallery/copyNames";
import { PublishSheet } from "./shell/PublishSheet";
import { StartPanel, type StartTab } from "./shell/StartPanel";
import { VersionHistorySheet } from "./shell/VersionHistorySheet";
import { SHELL_STRINGS } from "./shell/shellStrings";
import { pageChange } from "./shell/treeTools";
import { pickEditablePage, useEditorDocument } from "./shell/useEditorDocument";
import { useEditorShortcuts, useLeaveGuard } from "./shell/useEditorGuards";
import {
  ROOMY_QUERY,
  WIDE_QUERY,
  useMediaQuery,
  deviceOfThisScreen,
  useStoredFlag,
  type EditorDevice,
  type PreviewControls,
} from "./shell/useEditorLayout";
import type { WarningPlace } from "./shell/publishChecks";
import { usePublishFlow } from "./shell/usePublishFlow";
import { useSectionEdits } from "./shell/useSectionEdits";
import type { PageSettingsTab } from "./PageSettingsDialog";
import { openGroup } from "./inspector/groupState";
import { fontTarget, requestFontFocus } from "@/components/fonts/fontFocus";
import { EditorFontsContext, editorFontsValue } from "@/lib/editorFonts";

/** How long a selection on the page waits before the end panel takes its room. */
const DOUBLE_CLICK_MS = 350;

/**
 * The website editor — the real storefront, live, with the tools around it.
 *
 * This file is the shell: it holds what is selected and which sheet is open,
 * and joins the zones, each in ./shell:
 *
 *  - the toolbar (EditorToolbar): back, the site and its status, the page
 *    switcher, the device switch, undo / redo, the save state in words, «…»
 *    and «انشر»;
 *  - start (StartPanel): the open page's sections and the site's pages;
 *  - centre (EditorStage + EditorCanvas): the storefront itself, where a click
 *    selects, a double-click types, an image opens the media library and a
 *    selected section carries its own small bar;
 *  - end (EndPanel): the inspector of whatever is selected, or the store look
 *    when it was opened; closed otherwise, so the store has that room.
 *
 * Below lg the stage fills the screen: the side panels become sheets opened
 * from a bottom bar (PhoneDock), and the inspector rises as a bottom sheet
 * over the lower part of the store (PhoneInspectorSheet).
 *
 * What is edited and how it is saved is useEditorDocument's (the page draft
 * saves by itself, the look only when asked); the edits themselves are
 * useSectionEdits'; the keys and the leave guard are useEditorGuards'.
 * Selection has two levels — a section, and one element inside it — and
 * Escape steps up through them.
 */

type ImageRequest =
  | { kind: "field"; sectionId: string; elementId: string; field: string }
  | { kind: "apply"; apply: (url: string) => void };

export function WebsiteEditorPage() {
  // The shared editor pieces (inspector, library, image pickers) speak the
  // dashboard's language here; the funnel builder sets its own.
  const { locale } = useLocale();
  return (
    <EditorLocaleContext.Provider value={locale}>
      <WebsiteEditor />
    </EditorLocaleContext.Provider>
  );
}

function WebsiteEditor() {
  const { websiteId = "" } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const workspaceId = useWorkspaceId();
  const { currentWorkspace, refresh: refreshStore } = useWorkspace();
  const storeLanguage = storeLanguageOf(currentWorkspace);
  const toast = useToast();
  const locale = useEditorLocale();
  const { language } = useLocale();
  const ui = editorUi(locale);
  const t = useT(SHELL_STRINGS);

  const doc = useEditorDocument(workspaceId, websiteId, searchParams.get("page"));
  // The look being edited says which template is worn: a site not published yet may wear another than the live store.
  const xsLook = doc.look.xsLook ?? null;
  // The imported templates' extras — their bands in the library, their tools on the page, the store's
  // own pages in the page list, copy and paste — on a store that wears one of those templates (or while
  // XS_ONLY is on). Any other store's editor is as it was.
  const xsEditor = xsLook !== null || XS_ONLY;

  /**
   * A template logo resized on the canvas (lib/canvasDrag.ts): its height on
   * the screen being previewed, in the store look's header or footer — one
   * undo step, or with `key` one per burst of arrow presses.
   */
  function resizeLogo(edit: Extract<CanvasEdit, { kind: "logo-size" }>, key?: string) {
    const { look } = doc;
    const part = look[edit.part];
    doc.updateLook({ ...look, [edit.part]: { ...part, sizes: withShellSize(part.sizes, "logo", edit.device, edit.px) } }, key);
  }

  /**
   * A template header's part moved on the canvas (xsShellLayout.ts), on the
   * screen it was moved on: one undo step, or with `key` one per burst of
   * arrow presses.
   */
  function moveShellPart(move: { id: string; zone: string; before: string | null; after: string | null; device: Extract<CanvasEdit, { kind: "shell-move" }>["device"] }, key?: string) {
    if (!HEADER_ZONES.includes(move.zone as HeaderZone)) return;
    const { look } = doc;
    const zones = zonesOn(look.header.zones, move.device, xsLook);
    const next = movePartBeside(zones, move.id, move.zone as HeaderZone, move.before, move.after);
    if (JSON.stringify(next) === JSON.stringify(zones)) return;
    doc.updateLook({ ...look, header: { ...look.header, zones: withZonesOn(look.header.zones, move.device, next, xsLook) } }, key);
  }
  const { site, website, pages, page, sections, look, treeMeta } = doc;

  // --- layout ---------------------------------------------------------------
  /** From lg: three zones side by side. Under it: the stage, a bottom bar and sheets. */
  const wide = useMediaQuery(WIDE_QUERY, true);
  /** From md the toolbar has the device switch; under it the phone IS the device. */
  const roomy = useMediaQuery(ROOMY_QUERY, true);
  // The stage opens on the screen the merchant is using (deviceOfThisScreen); each side panel shown or hidden is remembered in this browser.
  const [device, setDevice] = useState<EditorDevice>(deviceOfThisScreen);
  const [startShown, setStartShown] = useStoredFlag("zimos:website-editor:start-panel", true);
  /** The store look, opened in the end panel. Nothing selected and no look open: the store has that room. */
  const [lookShown, setLookShown] = useState(false);
  /** A click on the page opened the inspector: it waits out a possible second click, so the store does not move under it. */
  const [inspectorHeld, setInspectorHeld] = useState(false);
  const heldTimer = useRef<number | undefined>(undefined);
  const [tipsShown, setTipsShown] = useStoredFlag("zimos:website-editor:canvas-tips", true);
  const [startTab, setStartTab] = useState<StartTab>("sections");

  // --- selection: a section, and one element inside it ----------------------
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  /** The element that opened by itself with its section (soleElementId), not picked: the keys still act on the section. */
  const [autoElementId, setAutoElementId] = useState<string | null>(null);
  /** The entry of the element's list the preview pressed (a slide, a card): its card opens in the inspector. */
  const [focusItem, setFocusItem] = useState<FocusItem | null>(null);
  /** The announcement bar, header or footer, when one of those is open instead of a section. */
  const [selectedShell, setSelectedShell] = useState<ShellPart | null>(null);
  const [shellPartFocus, setShellPartFocus] = useState<{ id: string; nonce: number } | null>(null);
  // One of the store's own pages in the preview instead of the open page (StorePageList.tsx).
  // `?store=/cart` (the store's list of pages) opens on it; the address forgets it at once, below.
  const [storeView, setStoreView] = useState<StorePath | null>(() => storePathOf(searchParams.get("store")));
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("content");
  /** Where "add a section here" pointed; the next block from the library lands there. */
  const [insertIndex, setInsertIndex] = useState<number | null>(null);
  const [scrollRequest, setScrollRequest] = useState<{ sectionId: string; nonce: number } | null>(null);
  const [shellScrollRequest, setShellScrollRequest] = useState<{ part: ShellPart; nonce: number } | null>(null);

  // A freshly opened page starts with nothing selected (adjusted during render, like the seeding it follows).
  const [selectionFor, setSelectionFor] = useState<string | null>(null);
  const [pendingPlace, setPendingPlace] = useState<({ pageId: string } & WarningPlace) | null>(null);
  if (doc.seededPageId !== selectionFor) {
    setSelectionFor(doc.seededPageId);
    setSelectedSectionId(null);
    setSelectedElementId(null);
    setInsertIndex(null);
  }

  // --- the preview's own switches (driven from «…») --------------------------
  // Its light/dark mode (null: whatever the page opens in). The look panel
  // switches it to the mode whose accent is being edited.
  const [previewMode, setPreviewMode] = useState<ColorMode | null>(null);
  const [xray, setXray] = useState(false);
  /** The language the merchant asked to see the store in; until then it is the store's own. */
  const [pickedLocale, setPickedLocale] = useState<StoreLanguage | null>(null);
  const storeLocale = pickedLocale ?? storeLanguage;
  /** Hidden sections fold away in the list and leave the canvas. */
  const [hideHidden, setHideHidden] = useStoredFlag("zimos:website-editor:hide-hidden", false);
  const controlsRef = useRef<PreviewControls | null>(null);

  // --- sheets and dialogs -----------------------------------------------------
  const [libraryOpen, setLibraryOpen] = useState(false);
  /** Below lg: the section list, the store look and the inspector are sheets. */
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [lookOpen, setLookOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  /** Below lg, the first-run «لونه بهويتك»: the ready styles alone, in a short sheet under the store. */
  const [brandOpen, setBrandOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<PageSettingsTab>("seo");
  // `?new=page` (the website page's «إضافة صفحة») opens on the dialog; the address forgets it at once, below.
  const [showNewPage, setShowNewPage] = useState(searchParams.get("new") === "page");
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  /** Asked from the keyboard (Delete / Backspace): a stray key should not cost a section. */
  const [pendingDelete, setPendingDelete] = useState<PageSection | null>(null);
  const [pendingPageDelete, setPendingPageDelete] = useState<WebsitePage | null>(null);
  /** Page the merchant asked to switch to while this page's last changes could not be saved. */
  const [pendingLookRevert, setPendingLookRevert] = useState(false);
  const [pendingSwitchId, setPendingSwitchId] = useState<string | null>(null);
  /** In-app address the merchant tried to leave for with something unsaved, and what it was. */
  const [pendingLeave, setPendingLeave] = useState<{ to: string; reason: "page" | "look" } | null>(null);
  const [imageOpen, setImageOpen] = useState(false);
  const imageRequest = useRef<ImageRequest | null>(null);

  // --- what is selected, as things are now -----------------------------------
  const selected = sections.find((s) => s.id === selectedSectionId) ?? null;
  const elementId =
    selected && selectedElementId && sectionElements(selected).some((el) => el.id === selectedElementId)
      ? selectedElementId
      : null;
  // What Delete, Ctrl/⌘+C and Ctrl/⌘+D act on: the element the merchant picked, else the section.
  const keyElementId = elementId !== autoElementId ? elementId : null;
  const labels = useMemo(
    () => Object.fromEntries(sections.map((s) => [s.id, sectionName(s, locale)])),
    [sections, language, locale]
  );
  const tree = useMemo(() => ({ ...treeMeta, sections }), [treeMeta, sections]);
  // What every font field falls back to: the unsaved Store look's fonts and the open page's own (lib/editorFonts).
  const editorFonts = useMemo(() => editorFontsValue(look.fonts, treeMeta.font, xsLook !== null), [look.fonts, treeMeta.font, xsLook]);
  // What the library draws its sections in: the store's template, colour and look as the editor has them now.
  const libraryStore = useMemo(() => ({ look: xsLook, accent: accentOf(look) ?? undefined, theme: lookToPreview(look), language: storeLanguage } as const), [xsLook, look, storeLanguage]);
  const inlineText = useMemo(() => inlineTextIds(sections), [sections]);
  // The words of each band with many (an imported template's), which a double-click edits where they stand.
  const deepText = useMemo(() => deepTextOf(sections), [sections]);
  const hasUnpublished = useMemo(() => pages.some((p) => pageChange(p) !== "same"), [pages]);
  const slug = currentWorkspace?.slug ?? "";

  function revealInspector() {
    window.clearTimeout(heldTimer.current);
    setInspectorHeld(false);
    if (!wide) setInspectorOpen(true);
  }

  /** For a selection made on the page itself: with the end panel closed, it opens once a double-click had its time. */
  function holdInspector() {
    if (!wide || selected || selectedShell || lookShown) return;
    window.clearTimeout(heldTimer.current);
    setInspectorHeld(true);
    heldTimer.current = window.setTimeout(() => setInspectorHeld(false), DOUBLE_CLICK_MS);
  }

  /** Selecting from the editor side also brings the section into view in the preview. */
  function selectSection(sectionId: string, { scroll, reveal = true }: { scroll: boolean; reveal?: boolean }) {
    setSelectedSectionId(sectionId);
    // One of the store's own pages may be showing: a section of this page brings this page back.
    setStoreView(null);
    setFocusItem(null);
    // A section holding one element opens that element at once: no second click to reach its settings.
    const sole = soleElementId(sections.find((s) => s.id === sectionId));
    setSelectedElementId(sole);
    setAutoElementId(sole);
    setSelectedShell(null);
    setSectionsOpen(false);
    if (reveal) revealInspector();
    if (scroll) setScrollRequest((prev) => ({ sectionId, nonce: (prev?.nonce ?? 0) + 1 }));
  }

  /** A click on an element of the selected section — in the preview, or in the section list. */
  function selectElement(target: { sectionId: string; elementId: string; item?: string }) {
    setSelectedSectionId(target.sectionId);
    setStoreView(null);
    pickElement(target.elementId);
    const [list, at] = target.item ? target.item.split(".") : [];
    setFocusItem((prev) =>
      list && at ? { elementId: target.elementId, list, index: Number(at), nonce: (prev?.nonce ?? 0) + 1 } : null
    );
    setSelectedShell(null);
    setSectionsOpen(false);
    revealInspector();
  }

  /** An element the merchant chose (on the page, in the section list, in the inspector); null steps back to its section. */
  function pickElement(elementId: string | null) {
    setSelectedElementId(elementId);
    setAutoElementId(null);
  }

  /**
   * The canvas's "Aa": the element (or, from the section's bar, the section)
   * selected, its Style page open, its Font group open and its first picker
   * focused (components/fonts/fontFocus.ts).
   */
  function pickFont({ sectionId, elementId: picked }: { sectionId: string; elementId: string | null }) {
    if (picked) selectElement({ sectionId, elementId: picked });
    else {
      selectSection(sectionId, { scroll: false });
      pickElement(null);
    }
    setInspectorTab("style");
    openGroup(picked ? "style:font" : "style:section-font");
    requestFontFocus(picked ? fontTarget.element(picked) : fontTarget.section(sectionId));
  }

  /** Page settings, on the tab asked for (the Store look's "This page's font…" opens Font). */
  function openPageSettings(tab: PageSettingsTab = "seo") {
    setSettingsTab(tab);
    setSettingsOpen(true);
    if (tab === "font") requestFontFocus(fontTarget.page);
  }

  /** Opens the announcement bar's, header's or footer's panel — and, from the editor side, scrolls the preview to it. */
  function selectShell(part: ShellPart, { scroll, xsPart }: { scroll: boolean; xsPart?: string }) {
    setSelectedShell(part);
    setShellPartFocus((prev) => (xsPart ? { id: xsPart, nonce: (prev?.nonce ?? 0) + 1 } : null));
    setSelectedSectionId(null);
    setSelectedElementId(null);
    setSectionsOpen(false);
    setLookOpen(false);
    revealInspector();
    if (scroll) setShellScrollRequest((prev) => ({ part, nonce: (prev?.nonce ?? 0) + 1 }));
  }

  function clearSelection() {
    // The tips are for the first time something is selected; after it they are known.
    if (tipsShown && (selected || selectedShell)) setTipsShown(false);
    setSelectedSectionId(null);
    setSelectedElementId(null);
    setSelectedShell(null);
    setInspectorOpen(false);
  }

  /** Escape: the element, then its section, then nothing. True when there was something to let go of. */
  function stepSelectionUp(): boolean {
    if (keyElementId) {
      setSelectedElementId(null);
      return true;
    }
    if (selected || selectedShell) {
      clearSelection();
      return true;
    }
    return false;
  }

  /** The store look: the end panel shows it when nothing is selected; on a phone it is a sheet. */
  function showStoreLook() {
    clearSelection();
    if (wide) setLookShown(true);
    else setLookOpen(true);
  }

  // --- edits ----------------------------------------------------------------
  const edits = useSectionEdits({
    doc,
    selectedSectionId,
    storeLanguage,
    // A section an edit made or landed in. On a phone it is shown first; its
    // inspector stays one tap away on the bottom bar instead of covering it.
    onSelect: (sectionId, how) => selectSection(sectionId, { scroll: how.scroll, reveal: wide }),
    onDeselect: clearSelection,
  });

  /** "+" between two sections — in the preview or in the list: the library opens, and its pick lands there. */
  function requestInsert(index: number | null) {
    setInsertIndex(index);
    setSectionsOpen(false);
    setLibraryOpen(true);
  }

  function addBlock(preset: BlockPreset) {
    void edits.addPreset(preset, insertIndex ?? sections.length);
    setInsertIndex(null);
    setLibraryOpen(false);
  }

  function insertSaved(section: PageSection) {
    edits.addSection(section, insertIndex);
    setInsertIndex(null);
    setLibraryOpen(false);
  }

  // --- pictures: one media picker for the canvas and the inspector ---------------
  function requestImage(request: ImageRequest) {
    imageRequest.current = request;
    setImageOpen(true);
  }

  function imagePicked(file: { url: string; id?: string }) {
    const request = imageRequest.current;
    imageRequest.current = null;
    setImageOpen(false);
    if (!request) return;
    if (request.kind === "apply") request.apply(file.url);
    else edits.setImage(request, file.url);
  }

  // --- saving -------------------------------------------------------------------

  /** Why the draft can't be stored: a newer one is there and the merchant has not chosen (ChangedElsewhere), or the save failed. */
  const notSaved = doc.changedPage ? t.changedPage : doc.changedLook ? t.changedLook : doc.changedCode ? t.changedCode : ui.saveFailed;

  /** Ctrl/⌘+S: everything now — the page draft, and the look if it has changes (what the old Save did). */
  async function saveNow() {
    const hadPage = doc.pageDirty;
    const hadLook = doc.lookDirty;
    if (doc.draftsLook) {
      if (!doc.unsaved) return;
      if (await doc.flush()) toast.success(t.draftSaved);
      else toast.error(notSaved);
      return;
    }
    if (!hadPage && !hadLook) return;
    const pageOk = await doc.flush();
    const lookOk = hadLook ? await doc.saveLook() : true;
    if (!pageOk) toast.error(notSaved);
    else if (!lookOk) toast.error(ui.lookSaveFailed);
    else toast.success(hadPage && hadLook ? ui.savedBoth : hadLook ? ui.lookSaved : ui.pageSaved);
  }

  /** "Try again" after a failed save of the draft. */
  async function retrySave() {
    const stored = await doc.flush();
    if (!stored) toast.error(notSaved);
  }

  async function saveLookNow() {
    const stored = await doc.saveLook();
    if (stored) toast.success(ui.lookSaved);
    else toast.error(ui.lookSaveFailed);
  }

  // --- pages --------------------------------------------------------------------

  /**
   * Switching pages replaces what is on the canvas, so the open page's last
   * changes are stored first. Only if that fails is the merchant asked.
   * (An unsaved store look is workspace-wide and survives the switch.)
   */
  /** One of the store's own pages in the preview: nothing on it is a section of the page to select. */
  function openStoreView(path: StorePath) {
    setStoreView(path);
    setSelectedSectionId(null);
    setSelectedElementId(null);
  }

  // A place the publish sheet pointed at: opened once its page is the one on the canvas.
  useEffect(() => {
    if (!pendingPlace || doc.seededPageId !== pendingPlace.pageId) return;
    const { sectionId, elementId: placeElement, item } = pendingPlace;
    setPendingPlace(null);
    setStoreView(null);
    selectElement({ sectionId, elementId: placeElement, item });
    setScrollRequest((prev) => ({ sectionId, nonce: (prev?.nonce ?? 0) + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- selectElement is the page's own, new each render
  }, [pendingPlace, doc.seededPageId]);

  // The address names the open page (none for home), so a refresh or a copied link opens the same one.
  const openPage = pages.find((p) => p.id === doc.selectedPageId) ?? null;
  const addressPage = openPage && openPage.id !== pickEditablePage(pages)?.id ? openPage.id : null;
  const openPageId = openPage?.id ?? null;
  useEffect(() => {
    if (openPageId === null) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (addressPage) next.set("page", addressPage);
        else next.delete("page");
        next.delete("new");
        next.delete("store");
        return next;
      },
      { replace: true }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setSearchParams is new each time the address changes
  }, [openPageId, addressPage]);

  async function requestPageSwitch(pageId: string) {
    if (pageId === doc.selectedPageId) return;
    const stored = await doc.flush();
    if (!stored) {
      setPendingSwitchId(pageId);
      return;
    }
    doc.openPage(pageId);
  }

  async function createPage(payload: CreateWebsitePagePayload) {
    // The new page opens at once; what is on the canvas now is stored before it goes.
    const stored = await doc.flush();
    if (!stored) throw new Error(t.switchBody);
    const created = await doc.createPage(payload);
    setShowNewPage(false);
    toast.success(ui.pageCreated(created.title));
  }

  // --- the pages' own tools: details, menus, order and copies -----------------------
  const editingPage = pages.find((p) => p.id === editingPageId) ?? null;
  const headerMenu = doc.look.header.menu;
  const productsMenu = (headerMenu ?? []).some((link) => link.href.split("?")[0] === "/products")
    ? "added"
    : (headerMenu?.length ?? 1) >= MAX_MENU_LINKS
      ? "full"
      : "available";

  /** The store's own products page, added to the header menu; a store on the built-in menu keeps Home first. */
  function addProductsToMenu() {
    const label = storeLanguage === "ar" ? "المنتجات" : "Products";
    const menu = headerMenu ?? [newLink("home")];
    doc.updateLook({ ...doc.look, header: { ...doc.look.header, menu: [...menu, { ...newLink("page"), label, href: "/products" }] } });
    toast.success(ui.productsAdded);
  }

  /** Runs a page tool, saying what went wrong when the server refuses it. */
  function pageTool(run: () => Promise<unknown>) {
    run().catch((err: unknown) => toast.error(getErrorMessage(err)));
  }

  const pageManagement: PageManagement = {
    onEdit: (target) => setEditingPageId(target.id),
    onToggleMenu: (target, place) => pageTool(() => doc.savePageDetails(target.id, { [place]: target[place] !== true })),
    onReorder: (orderedIds) => pageTool(() => doc.reorderPages(orderedIds)),
    onDuplicate: (target) =>
      pageTool(async () => {
        // The copy is of what the merchant sees: an edit still waiting is stored first.
        if (!(await doc.flush())) throw new Error(t.switchBody);
        const created = await doc.duplicatePage(target, ui.pageCopyWord);
        toast.success(ui.pageCreated(created.title));
      }),
  };

  async function deletePage(target: WebsitePage) {
    const deleted = await doc.deletePage(target);
    setPendingPageDelete(null);
    if (deleted) toast.success(ui.pageDeleted(target.title));
  }

  // --- publish: the sheet that says what will change, then the one button ----------
  const publish = usePublishFlow(doc, slug);

  // --- first run ----------------------------------------------------------------
  // The template gallery sends a new site here with ?start=1. The steps show
  // until the site is published once, or the merchant puts them away.
  const firstRun = searchParams.get("start") === "1" && website !== null && website.publishedRevisionId === null;

  /** Step two. On a wide screen the look panel (ready styles first) beside the store; on a phone a short sheet under it. */
  function openBrand() {
    if (wide) {
      showStoreLook();
      return;
    }
    clearSelection();
    setBrandOpen(true);
  }

  function dismissGuide() {
    const next = new URLSearchParams(searchParams);
    next.delete("start");
    setSearchParams(next, { replace: true });
  }

  // --- never lose work: leaving, and the keys ------------------------------------

  /** Leaving for another screen: the draft is stored on the way; only what can't be is asked about. */
  async function leaveTo(to: string) {
    const stored = await doc.flush();
    if (!stored) setPendingLeave({ to, reason: "page" });
    else if (!doc.draftsLook && doc.lookDirty) setPendingLeave({ to, reason: "look" });
    else navigate(to);
  }
  useLeaveGuard(doc.unsaved, (to) => void leaveTo(to));

  useEditorShortcuts({
    save: () => void saveNow(),
    undo: doc.undo,
    redo: doc.redo,
    escape: stepSelectionUp,
    // Delete / Backspace on a selected section asks first: a stray key should not cost a section.
    remove: () => {
      if (!selected || keyElementId) return false;
      setPendingDelete(selected);
      return true;
    },
    ...(xsEditor
      ? {
          copy: () => edits.copy(selectedSectionId, keyElementId),
          // Pasting needs no selection: a copied section lands at the end of the page.
          paste: () => edits.paste(selectedSectionId, keyElementId),
          duplicate: () => edits.duplicateSelected(selectedSectionId, keyElementId),
        }
      : {}),
  });

  // --- what the zones show ------------------------------------------------------

  // «منشور» / «مسودة» / «فيه تغييرات ما اتنشرتش»: a published site whose drafts moved on says so.
  const status: SiteStatus | null = !website
    ? null
    : website.status === "suspended"
      ? "suspended"
      : website.status !== "published"
        ? "draft"
        : hasUnpublished || doc.pageDirty || (doc.draftsLook && doc.lookDirty)
          ? "changed"
          : "published";

  // The save state in a word or two, under the page's name on a phone (the toolbar says it in full from lg).
  const saveWords =
    doc.saveState === "failed"
      ? t.saveShortFailed
      : doc.saveState === "saving"
        ? t.saveShortSaving
        : doc.saveState === "saved"
          ? t.saveShortSaved
          : t.saveShortIdle;

  const dark = previewMode === "dark";
  function togglePreviewMode() {
    const next: ColorMode = dark ? "light" : "dark";
    setPreviewMode(next);
    controlsRef.current?.setColorMode(next);
  }
  function toggleXray() {
    const next = !xray;
    setXray(next);
    controlsRef.current?.setXray(next);
  }

  // «…»: what used to be buttons on two bars. A shareable link to the DRAFT is
  // not here: the API has none.
  const menu: EditorMenuItem[][] = [
    [
      ...(page ? [{ id: "settings", label: t.menuPageSettings, icon: IconSliders, onSelect: () => openPageSettings() }] : []),
      { id: "history", label: t.menuHistory, icon: IconClock, onSelect: () => setHistoryOpen(true) },
      ...(website?.status === "published" && slug
        ? [{ id: "live", label: t.menuLiveStore, icon: IconExternal, onSelect: publish.openStore }]
        : []),
    ],
    [
      { id: "look", label: t.menuStoreLook, icon: IconTheme, onSelect: showStoreLook },
    ],
    [
      { id: "mode", label: dark ? t.menuLight : t.menuDark, icon: dark ? IconSun : IconMoon, onSelect: togglePreviewMode },
      // The bar has the switch where it has room for it.
      ...(wide
        ? []
        : [
            {
              id: "language",
              label: storeLocale === "en" ? t.menuPreviewArabic : t.menuPreviewEnglish,
              icon: IconLanguage,
              onSelect: () => setPickedLocale(storeLocale === "en" ? "ar" : "en"),
            },
          ]),
      { id: "xray", label: xray ? t.menuXrayOff : t.menuXrayOn, icon: IconInspect, onSelect: toggleXray },
      { id: "refresh", label: t.menuRefresh, icon: IconRefresh, onSelect: () => controlsRef.current?.refresh() },
    ],
  ];

  const announcementOn = look.announcement.enabled && look.announcement.messages.some((m) => m.trim() !== "");

  const layerList = (variant: "panel" | "sheet") => (
    <LayerList
      variant={variant}
      sections={sections}
      selectedId={selectedSectionId}
      insertIndex={insertIndex}
      onSelect={(id) => selectSection(id, { scroll: true })}
      onDelete={edits.remove}
      onMove={edits.move}
      onInsertAt={requestInsert}
      onDuplicate={(section) => edits.duplicate(section.id)}
      onToggleHidden={(section) => edits.toggleHidden(section.id)}
      isHidden={sectionHidden}
      hideHidden={hideHidden}
      onHideHiddenChange={(hide) => {
        setHideHidden(hide);
        // What is no longer on the canvas is no longer picked either.
        if (hide && selected && sectionHidden(selected)) clearSelection();
      }}
      onSelectElement={(sectionId, id) => selectElement({ sectionId, elementId: id })}
      selectedElementId={elementId}
      selectedShell={selectedShell}
      onSelectShell={(part) => selectShell(part, { scroll: true })}
      announcementOn={announcementOn}
      pageTitle={xsEditor && storeView ? page?.title : undefined}
    />
  );

  // The store's own pages, shown in the preview in the unsaved look (StorePageList.tsx); with the template's extras only.
  const shownStoreView = xsEditor ? storeView : null;
  const storePages = xsEditor ? <StorePageList current={storeView} onSelect={openStoreView} /> : null;
  const pageList = (
    <>
      <PageTabs
        variant="list"
        manage={pageManagement}
        pages={pages}
        selectedId={shownStoreView ? null : doc.selectedPageId}
        onSelect={(pageId) => {
          setStoreView(null);
          void requestPageSwitch(pageId);
        }}
        onDelete={setPendingPageDelete}
        onAdd={() => setShowNewPage(true)}
      />
      {storePages}
    </>
  );

  const lookPanel = (variant: "panel" | "sheet") => (
    <StoreLookPanel
      variant={variant}
      look={look}
      onChange={doc.updateLook}
      onEditShell={(part) => selectShell(part, { scroll: true })}
      storeName={currentWorkspace?.name ?? ""}
      previewMode={previewMode ?? "light"}
      onPreviewMode={setPreviewMode}
      onEditPageFont={page ? () => openPageSettings("font") : undefined}
    />
  );

  // The inspector of whatever is selected; null when nothing is.
  const inspector = selectedShell ? (
    <ShellPanel
      part={selectedShell}
      look={look}
      onChange={doc.updateLook}
      pages={pages}
      usage={doc.settingsUsage}
      onClose={clearSelection}
    />
  ) : selected ? (
    <SectionInspector
      section={selected}
      onChange={edits.update}
      namedStyles={namedStylesOf(treeMeta.globalStyles)}
      onNamedStylesChange={(named) =>
        // Saved with the page tree; the element that triggered it changes too.
        doc.setTreeMeta((prev) => ({ ...prev, globalStyles: { ...(prev.globalStyles ?? {}), named } }))
      }
      onDelete={() => edits.remove(selected)}
      onDuplicate={() => edits.duplicate(selected.id)}
      onClose={clearSelection}
      focusElementId={elementId}
      focusItem={focusItem}
      tab={inspectorTab}
      onTabChange={setInspectorTab}
      onRequestImage={(apply) => requestImage({ kind: "apply", apply })}
      pages={pages}
      onFocusElementChange={pickElement}
      variant={wide ? "panel" : "sheet"}
    />
  ) : null;
  const selectionLabel = selectedShell ? shellPartLabel(selectedShell, ui) : selected ? labels[selected.id] : "";

  return (
    // A full-viewport page (mounted in EditorLayout, not DashboardLayout — see
    // App.tsx): a column of the toolbar, the strips that come and go, the three
    // zones, and on a phone the bottom bar. Only the zones scroll, each on its own.
    // (`size-full`, not `h-full`: index.css has an old rule for the previous editor's bar keyed on
    // `.flex.h-full.flex-col > .border-b.bg-paper-raised:first-child`, which would outrank the toolbar's glass.)
    // The screen the preview shows: what a per-screen setting is set for (editorScreen.tsx).
    <EditorScreenProvider value={screenOf(roomy ? device : "phone")}>
    <EditorFontsContext.Provider value={editorFonts}>
    <WornLookContext.Provider value={xsLook}>
    <ShellPartFocusProvider value={shellPartFocus}>
    <div data-slot="editor" className="flex size-full flex-col">
      <EditorToolbar
        siteName={website ? (website.status === "published" ? website.name : copyNameOf(website)) : ui.editorTitle}
        status={status}
        switcher={
          site.data && (
            <PageSwitcher
              pages={pages}
              page={page}
              extra={storePages}
              title={shownStoreView ? storePageName(shownStoreView, locale) : undefined}
              onSelect={(pageId) => {
                setStoreView(null);
                void requestPageSwitch(pageId);
              }}
              onDelete={setPendingPageDelete}
              onAdd={() => setShowNewPage(true)}
              asSheet={!roomy}
              caption={saveWords}
              captionTone={doc.saveState === "failed" ? "alert" : "quiet"}
            />
          )
        }
        device={device}
        onDeviceChange={setDevice}
        storeLocale={storeLocale}
        onStoreLocaleChange={setPickedLocale}
        canUndo={doc.canUndo}
        canRedo={doc.canRedo}
        onUndo={doc.undo}
        onRedo={doc.redo}
        saveState={doc.saveState}
        onSaveNow={() => void retrySave()}
        menu={menu}
        onPublish={publish.start}
        publishDisabled={!website}
        panels={
          wide
            ? {
                start: startShown,
                onStart: () => setStartShown(!startShown),
                look: lookShown && !inspector,
                onLook: () => (lookShown && !inspector ? setLookShown(false) : showStoreLook()),
              }
            : null
        }
      />

      {firstRun && (
        <GuideStrip brandDone={doc.lookSaves > 0 || (doc.draftsLook && doc.lookDirty)} onBrand={openBrand} onPublish={publish.start} onDismiss={dismissGuide} />
      )}

      {/* The template's sample words in the other language than the store's: one press puts them right. */}
      <DemoLanguageBar
        xsLook={xsLook}
        language={storeLanguage}
        sections={doc.sections}
        look={doc.look}
        onApply={(sections, next) => {
          doc.setSections(() => sections);
          doc.updateLook(next);
        }}
      />

      <ChangedElsewhere doc={doc} />

      {/* A failed save says so in words, with the reason and the way out. The changes stay in memory. */}
      {doc.saveState === "failed" && (doc.saveError !== null || (!doc.changedPage && !doc.changedLook)) && (
        <div
          role="alert"
          data-slot="editor-alert"
          className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-line bg-danger-soft px-3 py-2"
        >
          <p className="min-w-0 flex-1 basis-56 text-sm text-ink">
            <span className="font-medium text-danger">{t.saveErrorTitle}</span> {doc.saveError}
          </p>
          <Button type="button" variant="outline" size="sm" className="rounded-full px-3" onClick={() => void retrySave()}>
            {t.retry}
          </Button>
        </div>
      )}

      <div className="min-h-0 flex-1">
        <DataState
          loading={site.loading}
          error={site.error}
          empty={!site.data}
          emptyMessage={ui.noPagesToEdit}
          onRetry={() => void site.refresh()}
        >
          <div className="flex h-full min-h-0">
            {wide && startShown && (
              <StartPanel
                tab={startTab}
                onTabChange={setStartTab}
                sections={layerList("panel")}
                pages={pageList}
                onAddSection={() => requestInsert(null)}
              />
            )}

            <EditorStage
              device={roomy ? device : "phone"}
              onClear={clearSelection}
              tips={tipsShown && (selectedSectionId || selectedShell) ? <CanvasTips onDismiss={() => setTipsShown(false)} /> : null}
              bar={
                doc.lookDirty && !doc.draftsLook ? (
                  <LookBar
                    saving={doc.savingLook}
                    error={doc.lookError}
                    onSave={() => void saveLookNow()}
                    onRevert={() => setPendingLookRevert(true)}
                  />
                ) : null
              }
            >
              {!page ? (
                <div className="flex h-full items-center justify-center p-6">
                  <div className="max-w-sm rounded-[1.5rem] bg-paper-raised px-6 py-8 text-center ring-1 ring-line">
                    <p className="text-sm leading-6 text-ink-soft">{ui.noPages}</p>
                    <Button type="button" variant="secondary" className="zimos-editor-soft mt-4 h-11 rounded-full px-5" onClick={() => setShowNewPage(true)}>
                      <IconPlus className="size-4" aria-hidden />
                      {t.newPage}
                    </Button>
                  </div>
                </div>
              ) : (
                <EditorCanvas
                  storePath={shownStoreView}
                  pageKey={doc.seededPageId}
                  templateTools={xsEditor}
                  onPickLogo={(part) =>
                    // A click on the picked header's or footer's logo: the media library, then the store's logo
                    // (the one every part shows) — or the footer's own picture, where the footer has one.
                    requestImage({
                      kind: "apply",
                      apply: (url) => {
                        const look = doc.look;
                        doc.updateLook(
                          part === "footer" && look.footer.logoImage
                            ? { ...look, footer: { ...look.footer, logoImage: url } }
                            : { ...look, logoUrl: url, header: { ...look.header, logoImage: undefined } },
                          "canvas:logo"
                        );
                      },
                    })
                  }
                  workspaceId={workspaceId}
                  tree={tree}
                  look={look}
                  savedThemeSettings={doc.isCopy ? undefined : currentWorkspace?.themeSettings}
                  shellDirty={doc.shellDirty}
                  device={roomy ? device : "phone"}
                  onDeviceChange={setDevice}
                  controlsRef={controlsRef}
                  storeLocale={storeLocale}
                  hideHidden={hideHidden}
                  colorMode={previewMode}
                  onColorModeChange={setPreviewMode}
                  selectedSectionId={selectedSectionId}
                  // An element that only opened with its section is not picked on the page: the section keeps its bar.
                  selectedElementId={keyElementId}
                  selectedShell={selectedShell}
                  labels={labels}
                  inlineText={inlineText}
                  deepText={deepText}
                  scrollRequest={scrollRequest}
                  shellScrollRequest={shellScrollRequest}
                  onSelectSection={(id) => {
                    // A store page's own bands are not sections of this page.
                    if (shownStoreView) return;
                    selectSection(id, { scroll: false });
                    holdInspector();
                  }}
                  onSelectElement={(target) => {
                    if (shownStoreView) return;
                    selectElement(target);
                    holdInspector();
                  }}
                  onSelectShell={(part, xsPart) => {
                    selectShell(part, { scroll: false, xsPart });
                    holdInspector();
                  }}
                  onInsert={requestInsert}
                  onMoveSection={edits.moveBy}
                  onSectionAction={edits.act}
                  onPickFont={pickFont}
                  onPickImage={(target) => {
                    // A band with many pictures names the one that was pressed by its address, not by a field.
                    const { src, nth, elementId: picked } = target;
                    if (src) requestImage({ kind: "apply", apply: (url) => edits.replacePicture(picked, src, nth ?? 0, url) });
                    else requestImage({ kind: "field", sectionId: target.sectionId, elementId: picked, field: target.field });
                  }}
                  onCanvasEdit={(edit) =>
                    edit.kind === "logo-size"
                      ? resizeLogo(edit)
                      : edit.kind === "shell-move"
                        ? moveShellPart(edit)
                        : edits.applyCanvas(edit)
                  }
                  onCanvasStep={(step) => {
                    if (step.kind === "shell-part") {
                      // One arrow press, placed by the frame; a burst is one undo step.
                      moveShellPart({ ...step, id: step.partId }, `canvas:part:${step.partId}`);
                      return;
                    }
                    const edit = step.kind === "logo" ? stepEdit(step) : null;
                    if (edit?.kind === "logo-size") resizeLogo(edit, `canvas:logo:${edit.part}`);
                    else edits.stepCanvas(step);
                  }}
                  onTextEdit={edits.editText}
                  onCanvasKey={(key) => {
                    // The same keys as on the editor itself (useEditorShortcuts), pressed while the page had the focus.
                    // The frame hands them over only with the template's tools (templateTools).
                    if (!xsEditor) return;
                    if (key === "copy") edits.copy(selectedSectionId, keyElementId);
                    else if (key === "paste") edits.paste(selectedSectionId, keyElementId);
                    else if (key === "duplicate") edits.duplicateSelected(selectedSectionId, keyElementId);
                    else if (key === "undo") doc.undo();
                    else if (key === "redo") doc.redo();
                    else if (key === "delete" && selected && !keyElementId) setPendingDelete(selected);
                  }}
                />
              )}
            </EditorStage>

            {wide && (inspector ? !inspectorHeld : lookShown) && (
              <EndPanel>
                {inspector ?? (
                  <>
                    <LookIntro onRevert={doc.draftsLook && doc.lookDirty ? () => setPendingLookRevert(true) : undefined} onClose={() => setLookShown(false)} />
                    {lookPanel("panel")}
                  </>
                )}
              </EndPanel>
            )}
          </div>
        </DataState>
      </div>

      {!wide && site.data && (
        <PhoneDock
          onSections={() => setSectionsOpen(true)}
          onAdd={() => requestInsert(null)}
          onLook={showStoreLook}
          edit={inspector && !inspectorOpen ? { label: selectionLabel, onOpen: () => setInspectorOpen(true) } : null}
        />
      )}

      {/* Below lg the side panels are sheets. */}
      {!wide && (
        <>
          <PhoneSheets
            sectionsOpen={sectionsOpen}
            onSectionsOpenChange={setSectionsOpen}
            sectionList={layerList("sheet")}
            lookOpen={lookOpen}
            onLookOpenChange={setLookOpen}
            lookPanel={lookPanel("sheet")}
            brandOpen={brandOpen}
            onBrandOpenChange={setBrandOpen}
            presets={
              <ThemePresetRow
                look={look}
                onChange={doc.updateLook}
                storeName={currentWorkspace?.name ?? ""}
                previewMode={previewMode ?? "light"}
                variant="sheet"
                className="[--look-bleed:1.25rem]"
              />
            }
            lookDirty={doc.lookDirty}
            savingLook={doc.savingLook}
            // A look that waits as a draft has nothing to save here: it goes live with the publish.
            onSaveLook={doc.draftsLook ? undefined : () => void saveLookNow()}
            onRevertLook={() => setPendingLookRevert(true)}
          />
          {/* Not a dialog: the store above it stays alive (see PhoneInspectorSheet). */}
          {inspectorOpen && inspector && (
            <PhoneInspectorSheet title={selectionLabel || t.editSheet} onHide={() => setInspectorOpen(false)}>
              {inspector}
            </PhoneInspectorSheet>
          )}
        </>
      )}

      {/* The library: where every new section comes from, at the place that was pointed at. */}
      <BlockLibrarySheet
        open={libraryOpen}
        onOpenChange={(open) => {
          setLibraryOpen(open);
          if (!open) setInsertIndex(null);
        }}
        onPick={addBlock}
        // Saved sections live in the library too, under their own chip.
        onInsertSaved={insertSaved}
        insertIndex={insertIndex}
        templateBands={xsEditor}
        store={libraryStore}
      />

      <MediaPicker
        open={imageOpen}
        onOpenChange={(open) => {
          if (!open) setImageOpen(false);
        }}
        onPick={imagePicked}
        accept="image"
        title={t.pickImage}
      />

      <PublishSheet
        open={publish.open}
        onOpenChange={publish.setOpen}
        workspaceId={workspaceId}
        website={website}
        pages={pages}
        checking={publish.checking}
        publishing={publish.publishing}
        error={publish.error}
        problems={publish.problems}
        lookDirty={doc.lookDirty}
        look={doc.look}
        onPublish={() => void publish.publishNow()}
        onOpenPage={(pageId) => {
          publish.setOpen(false);
          void requestPageSwitch(pageId);
        }}
        onOpenWarning={(warning) => {
          publish.setOpen(false);
          if (!warning.page) return selectShell(warning.part ?? "header", { scroll: true });
          if (warning.place) setPendingPlace({ pageId: warning.page.id, ...warning.place });
          void requestPageSwitch(warning.page.id);
        }}
      />

      <VersionHistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        workspaceId={workspaceId}
        websiteId={websiteId}
        // A copy that was live once still names the version it had then: shoppers do not see it now.
        liveRevisionId={website && !doc.isCopy ? (website.publishedRevisionId ?? null) : null}
        copy={doc.isCopy}
        onRestored={async () => {
          await doc.reloadSite();
          // Its look went live with it.
          if (doc.isCopy) await refreshStore({ silent: true });
        }}
      />

      {settingsOpen && page && (
        <EditorPageSettings
          key={page.id}
          page={page}
          treeMeta={treeMeta}
          onTreeMetaChange={doc.setTreeMeta}
          onSaveSeo={(seo) => doc.saveSeo(page.id, seo)}
          initialTab={settingsTab}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <NewPageDialog
        open={showNewPage}
        onClose={() => setShowNewPage(false)}
        onCreate={createPage}
        takenPaths={pages.map((p) => p.path)}
        language={storeLanguage}
        productsMenu={productsMenu}
        onAddProductsToMenu={addProductsToMenu}
      />
      {editingPage && (
        <PageDetailsDialog
          key={editingPage.id}
          page={editingPage}
          takenPaths={pages.filter((p) => p.id !== editingPage.id).map((p) => p.path)}
          onClose={() => setEditingPageId(null)}
          onSave={async (patch) => {
            const saved = await doc.savePageDetails(editingPage.id, patch);
            toast.success(saved.redirectCreated ? ui.pageMoved(saved.redirectCreated.fromPath, saved.path) : ui.pageDetailsSaved(saved.title));
          }}
        />
      )}

      {/* Only the keyboard asks: a button deletes at once and offers Undo. */}
      <ConfirmDialog
        open={pendingDelete !== null}
        title={ui.deleteSectionTitle}
        description={pendingDelete ? ui.deleteSectionBody(sectionName(pendingDelete, locale)) : undefined}
        confirmLabel={ui.deleteSection}
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) edits.remove(pendingDelete);
          setPendingDelete(null);
        }}
      />

      <ConfirmDialog
        open={pendingPageDelete !== null}
        title={ui.deletePageTitle}
        description={pendingPageDelete ? ui.deletePageBody(pendingPageDelete.title, pendingPageDelete.path) : undefined}
        confirmLabel={ui.deletePage}
        destructive
        onCancel={() => setPendingPageDelete(null)}
        onConfirm={() => pendingPageDelete && deletePage(pendingPageDelete)}
      />

      <ConfirmDialog
        open={pendingLookRevert}
        title={t.lookRevertTitle}
        description={t.lookRevertBody}
        confirmLabel={t.lookBack}
        destructive
        onCancel={() => setPendingLookRevert(false)}
        onConfirm={() => {
          doc.revertLook();
          setPendingLookRevert(false);
        }}
      />

      {/* Reached only when the page's last changes could not be stored. */}
      <ConfirmDialog
        open={pendingSwitchId !== null}
        title={t.leaveTitle}
        description={t.switchBody}
        confirmLabel={t.switchConfirm}
        destructive
        onCancel={() => setPendingSwitchId(null)}
        onConfirm={() => {
          if (pendingSwitchId) doc.openPage(pendingSwitchId);
          setPendingSwitchId(null);
        }}
      />

      <ConfirmDialog
        open={pendingLeave !== null}
        title={t.leaveTitle}
        description={pendingLeave?.reason === "look" ? t.leaveLookBody : t.leavePageBody}
        confirmLabel={t.leaveConfirm}
        destructive
        onCancel={() => setPendingLeave(null)}
        onConfirm={() => {
          const to = pendingLeave?.to;
          setPendingLeave(null);
          if (to) navigate(to);
        }}
      />
    </div>
    </ShellPartFocusProvider>
    </WornLookContext.Provider>
    </EditorFontsContext.Provider>
    </EditorScreenProvider>
  );
}
