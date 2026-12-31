import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { IconPin, IconUnpin } from "@/components/icons";
import { cn } from "@store-builder/ui";
import { dashboardGetShortcuts, dashboardSetShortcuts } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspace } from "@/context/WorkspaceContext";
import { NavRow } from "@/components/shell/SidebarNav";
import { useInstalledApps } from "@/lib/installedApps";
import { NAV_ITEMS, NAV_LABELS, findNavItem, isNavItemVisible } from "@/lib/navigation";
import { useWorkCounts } from "@/lib/workCounts";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { heading: "Shortcuts", pin: "Pin this page", unpin: "Unpin this page", full: "You can pin up to {n} pages." },
  ar: { heading: "الاختصارات", pin: "تثبيت هذه الصفحة", unpin: "إلغاء تثبيت هذه الصفحة", full: "يمكنك تثبيت {n} صفحات كحد أقصى." },
} satisfies Messages;

const MAX = 8;

/*
 * One list per store, shared by the side menu and the phone menu (both show
 * the pinned group), so a pin made in one shows in the other at once.
 */
let state: { workspaceId: string | null; shortcuts: string[] } = { workspaceId: null, shortcuts: [] };
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => state;
function setState(next: typeof state) {
  state = next;
  listeners.forEach((listener) => listener());
}

function load(workspaceId: string) {
  if (state.workspaceId === workspaceId) return;
  setState({ workspaceId, shortcuts: [] });
  dashboardGetShortcuts(apiClient, workspaceId)
    .then((shortcuts) => {
      if (state.workspaceId === workspaceId) setState({ workspaceId, shortcuts });
    })
    .catch(() => undefined);
}

function save(workspaceId: string, shortcuts: string[]) {
  const previous = state.shortcuts;
  setState({ workspaceId, shortcuts });
  dashboardSetShortcuts(apiClient, workspaceId, shortcuts).catch(() => {
    if (state.workspaceId === workspaceId) setState({ workspaceId, shortcuts: previous });
  });
}

/** One page's pin for this member: whether the menu has it, and the way to put it there or take it out. None for a page that is no entry of the menu. */
export function usePinnedPage(to: string): { pinned: boolean; full: boolean; toggle: () => void } | null {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const { shortcuts } = useSyncExternalStore(subscribe, snapshot);
  useEffect(() => {
    if (workspaceId) load(workspaceId);
  }, [workspaceId]);
  if (!workspaceId || !NAV_ITEMS.some((item) => item.to === to)) return null;
  const pinned = shortcuts.includes(to);
  return {
    pinned,
    full: !pinned && shortcuts.length >= MAX,
    toggle: () => save(workspaceId, pinned ? shortcuts.filter((page) => page !== to) : [...shortcuts, to]),
  };
}

interface SidebarShortcutsProps {
  onNavigate?: () => void;
  /** `rail` — the side menu's rows. `sheet` — the phone menu's two-column tiles. */
  variant?: "rail" | "sheet";
}

/**
 * Sidebar shortcuts (SPEC §18.6): the pages this member pinned, as the first
 * group of the menu once there is one, and the pin/unpin control for the page they are on.
 *
 * A pinned row is a way to a page, not the page's place in the menu: the row
 * in its own group is the one that lights up, so there is only ever one
 * "you are here". It carries the same badge of waiting work as that row.
 */
export function SidebarShortcuts({ onNavigate, variant = "rail" }: SidebarShortcutsProps) {
  const t = useT(STRINGS);
  const navLabels = useT(NAV_LABELS);
  const location = useLocation();
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const permissions = currentWorkspace?.permissions;
  const { shortcuts } = useSyncExternalStore(subscribe, snapshot);
  const counts = useWorkCounts(workspaceId, permissions);
  const apps = useInstalledApps();
  const sheet = variant === "sheet";

  useEffect(() => {
    if (workspaceId) load(workspaceId);
  }, [workspaceId]);

  if (!workspaceId) return null;

  const current = findNavItem(location.pathname);
  const pinned = shortcuts
    .map((to) => NAV_ITEMS.find((item) => item.to === to))
    .filter((item): item is (typeof NAV_ITEMS)[number] => Boolean(item && isNavItemVisible(item, permissions) && !apps.hides(item.to)));
  const isPinned = Boolean(current && shortcuts.includes(current.to));
  const canPin = Boolean(current && current.to !== "/" && (isPinned || shortcuts.length < MAX));

  function toggle() {
    if (!current || !workspaceId) return;
    save(workspaceId, isPinned ? shortcuts.filter((to) => to !== current.to) : [...shortcuts, current.to]);
  }

  // Nothing pinned: the group takes no space. The "Pin this page" line that sat
  // under the store switcher on every page is gone (the merchant asked): pages
  // already pinned keep their group, and its button pins or unpins the page open.
  if (pinned.length === 0) return null;

  const PinIcon = isPinned ? IconUnpin : IconPin;
  const pinLabel = isPinned ? t.unpin : t.pin;

  return (
    <div data-slot="menu-shortcuts" className={cn(!sheet && "zimos-menu-group mb-2 border-b border-line pb-2")}>
      <div className={cn("flex items-center gap-1", sheet ? "min-h-8 ps-1 pb-1" : "h-7 ps-3 pe-0.5 pointer-coarse:h-11 group-data-rail/menu:hidden")}>
        <span className={cn("min-w-0 flex-1 truncate font-semibold text-ink-soft", sheet ? "text-[13px]" : "text-[12px]")}>{t.heading}</span>
        {current && current.to !== "/" && (
          <button
            type="button"
            onClick={toggle}
            disabled={!canPin}
            title={!canPin ? fmt(t.full, { n: MAX }) : pinLabel}
            aria-label={pinLabel}
            aria-pressed={isPinned}
            className={cn(
              "zimos-menu-pin flex shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-[background-color,color,scale] duration-150 hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary active:scale-90 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:active:scale-100",
              sheet ? "-me-2 size-11" : "size-6 pointer-coarse:size-11"
            )}
          >
            <PinIcon className={sheet ? "size-[18px]" : "size-3.5"} aria-hidden />
          </button>
        )}
      </div>
      <div className={sheet ? "grid grid-cols-2 gap-2" : "flex flex-col gap-0.5"}>
        {pinned.map((item) => (
          <NavRow key={item.to} item={item} label={navLabels[item.key]} counts={counts} variant={variant} onNavigate={onNavigate} />
        ))}
      </div>
    </div>
  );
}
