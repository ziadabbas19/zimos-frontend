import { Outlet, useLocation } from "react-router-dom";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { IconCollapse, IconSidebar } from "@/components/icons";
import { FOCUS_TOGGLE_EVENT, KeyboardShortcuts } from "@/components/KeyboardShortcuts";
import { AccessBanner } from "@/components/AccessBanner";
import { BalanceWidget } from "@/components/OrdersLock";
import { EmailConfirmBanner } from "@/components/EmailConfirmBanner";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { StoreLinkBar } from "@/components/StoreLinkBar";
import { RouteErrorBoundary } from "@/components/RouteErrorBoundary";
import { NotificationsBell } from "@/components/NotificationsBell";
import { LiveUpdates } from "@/components/LiveUpdates";
import { PushBridge } from "@/components/push/PushBridge";
import { PushInstallBanner } from "@/components/push/PushInstallBanner";
import { CommandPalette } from "@/components/CommandPalette";
import { SidebarShortcuts } from "@/components/SidebarShortcuts";
import { MobileTabBar, type DockEditorState } from "@/components/MobileTabBar";
import { OverlayRoot } from "@/components/overlayRoot";
import { AccountMenu } from "@/components/shell/AccountMenu";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs";
import { PhoneMenu } from "@/components/shell/PhoneMenu";
import { SectionTabs } from "@/components/shell/SectionTabs";
import { SidebarNav } from "@/components/shell/SidebarNav";
import { useScrollRestoration } from "@/lib/scrollRestore";
import { storeTabIconOf } from "@/lib/storeIcon";
import { HELP_CHAT_ENABLED } from "@/lib/features";

// The assistant and its written answers in a file of their own: no page waits for them.
const HelpChat = lazy(() => import("@/components/help/HelpChat").then((m) => ({ default: m.HelpChat })));

const STRINGS = {
  en: {
    showMenu: "Show the side menu",
    foldMenu: "Fold the side menu",
    unfoldMenu: "Unfold the side menu",
    toolbar: "Toolbar",
  },
  ar: {
    showMenu: "إظهار القائمة الجانبية",
    foldMenu: "طي القائمة الجانبية",
    unfoldMenu: "توسيع القائمة الجانبية",
    toolbar: "شريط الأدوات",
  },
} satisfies Messages;

const SIDE_MENU_ID = "zimos-side-menu";
/** Whether the side menu is folded to a rail of icons, kept on this device. */
const RAIL_KEY = "zimos.menu.rail";

/**
 * The dashboard's frame, glass panes over the backdrop (`.glass-app`; the
 * material is in theme/liquid-glass.css and theme/glass/menu.css). From `md` up
 * the menu and the toolbar stand off the window's edges, like the page's cards:
 *
 *   - the side menu (components/shell/SidebarNav.tsx), from `md` up;
 *   - the toolbar: fold the side menu, where you are, search in the middle, then
 *     only what is used all day — the store's link, alerts and the account with
 *     its stores. The full width, the language and light or dark are set once:
 *     they are in the account menu (components/shell/AccountMenu.tsx);
 *   - the page.
 *
 * On a phone the side menu is the dock (components/MobileTabBar.tsx) and,
 * behind its last slot, the whole menu as a sheet (components/shell/PhoneMenu.tsx).
 */
export function DashboardLayout() {
  const { currentWorkspace } = useWorkspace();
  // Going back lands where the page was left; a new page starts at the top.
  useScrollRestoration();
  const location = useLocation();
  const t = useT(STRINGS);

  // Full screen: the side menu steps aside so the page has the whole width.
  const [focus, setFocus] = useState(() => {
    try {
      return localStorage.getItem("zimos.focus") === "on";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("zimos.focus", focus ? "on" : "off");
    } catch {
      /* private mode — non-fatal */
    }
  }, [focus]);
  const toggleFocus = useCallback(() => setFocus((on) => !on), []);
  useEffect(() => {
    window.addEventListener(FOCUS_TOGGLE_EVENT, toggleFocus);
    return () => window.removeEventListener(FOCUS_TOGGLE_EVENT, toggleFocus);
  }, [toggleFocus]);

  // The side menu folded to a rail of icons.
  const [rail, setRail] = useState(() => {
    try {
      return localStorage.getItem(RAIL_KEY) === "on";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(RAIL_KEY, rail ? "on" : "off");
    } catch {
      /* private mode — non-fatal */
    }
  }, [rail]);
  const toggleRail = useCallback(() => setRail((on) => !on), []);

  const [mobileOpen, setMobileOpen] = useState(false);
  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  // The bottom bar's editor, opened from the phone menu, which steps aside for it.
  const [dockEditor, setDockEditor] = useState<DockEditorState>({ open: false, opened: 0 });
  const customizeDock = useCallback(() => {
    setMobileOpen(false);
    setDockEditor((current) => ({ open: true, opened: current.opened + 1 }));
  }, []);
  const setDockEditorOpen = useCallback((open: boolean) => setDockEditor((current) => ({ ...current, open })), []);

  // The tab names the store being worked on, not the product — a merchant with
  // several stores open in several tabs can tell them apart. Falls back to the
  // product name until the workspace list resolves.
  const storeName = currentWorkspace?.name;
  useEffect(() => {
    document.title = storeName ? `${storeName} — Dashboard` : "Zimos — Merchant Dashboard";
  }, [storeName]);

  // The tab's icon is the store's too (lib/storeIcon.ts): its tab icon, else its
  // logo. A store with neither, and the moment before the list resolves, keep
  // index.html's ZIMOS icon, which each link remembers to go back to.
  const tabIcon = storeTabIconOf(currentWorkspace);
  useEffect(() => {
    for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')) {
      link.dataset.zimosIcon ??= link.getAttribute("href") ?? "";
      if (tabIcon) {
        link.href = tabIcon;
        link.removeAttribute("type");
      } else {
        link.setAttribute("href", link.dataset.zimosIcon);
      }
    }
  }, [tabIcon]);

  // A menu left open across navigation would cover the page it just opened.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="glass-app zimos-frame flex min-h-screen md:gap-3.5 md:p-3.5" data-focus={focus ? "on" : undefined}>
      <KeyboardShortcuts />
      <aside
        id={SIDE_MENU_ID}
        data-slot="side-menu"
        data-rail={rail ? "" : undefined}
        className="group/menu zimos-glass glass-nav zimos-floating zimos-menu sticky top-3.5 hidden h-[calc(100dvh-1.75rem)] w-[248px] shrink-0 rounded-3xl data-rail:w-16 md:flex md:flex-col"
      >
        <SidebarNav shortcuts={<SidebarShortcuts />} />
      </aside>

      {/* Below `md` the side menu is hidden: the dock is the navigation, and its
          last slot opens the whole menu as a sheet. */}
      <PhoneMenu open={mobileOpen} onClose={closeMobile} onCustomizeDock={customizeDock} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          data-slot="toolbar"
          aria-label={t.toolbar}
          className="zimos-glass glass-nav glass-topbar zimos-floating zimos-toolbar sticky top-0 z-30 flex h-14 items-center gap-1 ps-4 pe-1.5 md:top-3.5 md:grid md:h-15 md:grid-cols-[minmax(0,1fr)_auto_minmax(max-content,1fr)] md:gap-3 md:rounded-[1.25rem] md:px-3"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {/* Phones open the menu from "More" in the dock; one way in, not two. */}
            {!focus && (
              <button
                type="button"
                onClick={toggleRail}
                aria-expanded={!rail}
                aria-controls={SIDE_MENU_ID}
                aria-label={rail ? t.unfoldMenu : t.foldMenu}
                title={rail ? t.unfoldMenu : t.foldMenu}
                className="zimos-tool hidden size-9.5 shrink-0 cursor-pointer items-center justify-center rounded-xl text-ink-soft transition-[background-color,color,scale] duration-150 hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 md:inline-flex pointer-coarse:size-11"
              >
                {/* The glyph's panel is on the side the menu is on: mirrored in Arabic. */}
                <IconSidebar className="size-[18px] rtl:-scale-x-100" aria-hidden />
              </button>
            )}
            <Breadcrumbs />
          </div>

          {/* In the middle of the bar, whatever stands on its two sides. */}
          <CommandPalette />

          <div className="flex shrink-0 items-center justify-end gap-1 md:gap-1.5">
            {/* The store's link, alerts and the account with its stores. The language, light or dark
                and the full width are in the account menu; on a phone also in the menu sheet. */}
            {/* The pay-per-order balance and the orders it still covers, on every page (locked orders on). */}
            <BalanceWidget />
            {currentWorkspace?.slug && <StoreLinkBar slug={currentWorkspace.slug} compact className="hidden md:flex" />}
            {/* Full screen is turned on from the account menu (or F); while it is on, this brings the side menu back. */}
            {focus && (
              <button
                type="button"
                onClick={toggleFocus}
                aria-expanded={false}
                aria-controls={SIDE_MENU_ID}
                aria-label={t.showMenu}
                title={t.showMenu}
                className="zimos-tool hidden size-9.5 shrink-0 cursor-pointer items-center justify-center rounded-xl text-ink-soft transition-[background-color,color,scale] duration-150 hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 md:inline-flex pointer-coarse:size-11"
              >
                <IconCollapse className="size-[18px]" aria-hidden />
              </button>
            )}
            <NotificationsBell />
            {/* The live updates' connection, toasts and sound (VITE_REALTIME_ENABLED); renders nothing. */}
            <LiveUpdates />
            {/* Device notifications in this browser (VITE_PUSH_ENABLED); renders nothing. */}
            <PushBridge />
            <AccountMenu />
          </div>
        </header>

        <SectionTabs />

        <main className="flex-1 p-4 sm:p-6">
          {/* The account's email still to confirm. */}
          <EmailConfirmBanner />
          {/* An iPhone or iPad in the browser: add Zimos to the Home Screen for notifications (VITE_PUSH_ENABLED).
              Not on the home page, where the notifications prompt (PushPrompt) says the same. */}
          {location.pathname !== "/" && <PushInstallBanner />}
          {/* Subscription expiring / expired, or the store suspended. */}
          <AccessBanner />
          {/* One crashing page shows an error here; the side menu and the
              toolbar stay up so the merchant can move on. */}
          <RouteErrorBoundary resetKey={location.pathname}>
            {/* Settles in when moving between sections; centres the page column (index.css). */}
            <div key={location.pathname.split("/")[1] ?? ""} className="page-in">
              <Outlet />
            </div>
          </RouteErrorBoundary>
          <OverlayRoot />
        </main>
      </div>
      {/* The help assistant: its button in the corner, its conversation on the side (off unless VITE_HELP_CHAT_ENABLED). */}
      {HELP_CHAT_ENABLED && (
        <Suspense fallback={null}>
          <HelpChat />
        </Suspense>
      )}
      <MobileTabBar onMore={openMobile} moreOpen={mobileOpen} editor={dockEditor} onEditorOpenChange={setDockEditorOpen} />
    </div>
  );
}
