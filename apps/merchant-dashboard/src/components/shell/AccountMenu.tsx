import { useRef, useState } from "react";
import { IconAccount, IconCaretDown, IconCheck, IconEdit, IconExpand, IconKeyboard, IconLanguage, IconMoon, IconPlus, IconSignOut, IconSun } from "@/components/icons";
import { toggleScheme, useAppearance } from "@store-builder/ui/appearance";
import { cn, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@store-builder/ui";
import { FOCUS_TOGGLE_EVENT, SHORTCUTS_HELP_EVENT } from "@/components/KeyboardShortcuts";
import { SignOutConfirmDialog } from "@/components/SignOutButton";
import { Avatar } from "@/components/shell/Avatar";
import { StoreTile } from "@/components/shell/StoreTile";
import { useAccountCard } from "@/components/shell/useAccountCard";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { storeLogoOf } from "@/lib/storeIcon";
import { useViewNavigate } from "@/lib/viewTransition";
import { useGuardedLeave } from "@/lib/useUnsavedGuard";

const STRINGS = {
  en: {
    accountMenu: "Account menu",
    stores: "Stores",
    openNow: "(open now)",
    addStore: "Add a store",
    editDetails: "Edit your details",
    otherAccount: "Use another account",
    fullScreen: "Hide the side menu",
    otherLanguage: "العربية",
    toDark: "Dark mode",
    toLight: "Light mode",
    shortcuts: "Keyboard shortcuts",
    signOut: "Sign out",
  },
  ar: {
    accountMenu: "قائمة الحساب",
    stores: "المتاجر",
    openNow: "(مفتوح الآن)",
    addStore: "إضافة متجر",
    editDetails: "تعديل بياناتك",
    otherAccount: "الدخول بحساب آخر",
    fullScreen: "إخفاء القائمة الجانبية",
    otherLanguage: "English",
    toDark: "الوضع الداكن",
    toLight: "الوضع الفاتح",
    shortcuts: "اختصارات لوحة المفاتيح",
    signOut: "تسجيل الخروج",
  },
} satisfies Messages;

/** A menu line: 36px with a mouse, 44px under a finger; rounded to sit inside the menu's own corners. */
const ITEM = "min-h-9 cursor-pointer gap-2.5 rounded-[0.625rem] px-2.5 pointer-coarse:min-h-11";

/**
 * The store being worked on and who is signed in, at the end of the toolbar:
 * the store's picture, with its name and the member's beside it from `lg` up.
 * It opens the account menu: the account, the stores with their pictures and
 * names (the open one ticked) and a way to add one, the member's own details,
 * then what is set once and left — full screen, the language, light or dark —
 * the keyboard shortcuts and sign out. Settings has its own row at the foot of
 * the side menu.
 */
export function AccountMenu() {
  const { user } = useAuth();
  const navigate = useViewNavigate();
  const leave = useGuardedLeave();
  const t = useT(STRINGS);
  // Sign out asks first (SignOutConfirmDialog), centred over the page; focus
  // returns to this trigger when the dialog closes.
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const { name: userLabel, letter, role } = useAccountCard();
  const { currentWorkspace, workspaces, selectWorkspace } = useWorkspace();
  const { locale, toggleLocale } = useLocale();
  const dark = useAppearance().look !== "light";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={triggerRef}
          render={
            <button
              type="button"
              aria-label={t.accountMenu}
              title={t.accountMenu}
              className="zimos-tool flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-[0.875rem] px-1.5 transition-[background-color,scale] duration-150 hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.97] aria-expanded:bg-paper-sunken motion-reduce:transition-none motion-reduce:active:scale-100 lg:pe-2.5"
            />
          }
        >
          {currentWorkspace ? (
            <StoreTile name={currentWorkspace.name} logo={storeLogoOf(currentWorkspace)} className="size-8 rounded-[0.625rem] text-sm" />
          ) : (
            <Avatar letter={letter} className="size-8 text-sm" />
          )}
          {/* On a wide screen the capsule says which store this is, and whose account, without being opened. */}
          <span className="hidden max-w-32 min-w-0 text-start lg:block xl:max-w-40">
            <span className="block truncate text-[13px] leading-4 font-semibold text-ink" dir="auto">
              {currentWorkspace?.name ?? userLabel}
            </span>
            {currentWorkspace && (
              <span className="mt-0.5 block truncate text-[11.5px] leading-4 text-ink-soft" dir="auto">
                {userLabel}
              </span>
            )}
          </span>
          <IconCaretDown className="hidden size-3.5 shrink-0 text-ink-soft lg:block" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="bottom" align="end" sideOffset={10} className="w-80 max-w-[calc(100vw-1.5rem)] rounded-[1.125rem] p-1.5">
          <div className="flex items-center gap-2.5 px-2.5 py-2">
            <Avatar letter={letter} className="size-9 text-sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{userLabel}</p>
              {user?.fullName && user.email && (
                <p className="truncate text-xs text-ink-soft" dir="ltr">
                  {user.email}
                </p>
              )}
            </div>
            {role && <span className="shrink-0 rounded-full bg-paper-sunken px-2 py-0.5 text-[11px] font-medium text-ink-soft">{role}</span>}
          </div>
          <DropdownMenuSeparator className="mx-1.5" />
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2.5 pt-1.5 pb-1">{t.stores}</DropdownMenuLabel>
            <div data-slot="account-stores" className="grid max-h-60 grid-cols-3 gap-1.5 overflow-y-auto p-1">
              {workspaces.map((workspace) => {
                const isCurrent = workspace.id === currentWorkspace?.id;
                return (
                  <DropdownMenuItem
                    key={workspace.id}
                    // Another store reloads the page for it: unsaved changes ask first.
                    onClick={() => (isCurrent ? undefined : leave(() => selectWorkspace(workspace.id)))}
                    title={workspace.name}
                    className={cn(
                      "min-w-0 cursor-pointer flex-col gap-1.5 rounded-[0.875rem] px-1.5 py-2.5 ring-1 ring-inset",
                      isCurrent ? "bg-primary-soft ring-primary" : "ring-line"
                    )}
                  >
                    <StoreTile name={workspace.name} logo={storeLogoOf(workspace)} className="size-10 rounded-[0.75rem] text-base" />
                    <span className={cn("w-full truncate text-center text-xs text-ink", isCurrent && "font-semibold")} dir="auto">
                      {workspace.name}
                    </span>
                    {isCurrent && (
                      <>
                        <IconCheck className="absolute end-1.5 top-1.5 size-3.5 text-primary" aria-hidden />
                        <span className="sr-only">{t.openNow}</span>
                      </>
                    )}
                  </DropdownMenuItem>
                );
              })}
            </div>
          </DropdownMenuGroup>
          <DropdownMenuItem onClick={() => leave(() => navigate("/workspaces"))} className={ITEM}>
            <IconPlus className="size-[18px] text-ink-soft" aria-hidden />
            {t.addStore}
          </DropdownMenuItem>
          <DropdownMenuSeparator className="mx-1.5" />
          <DropdownMenuItem onClick={() => leave(() => navigate("/settings?tab=profile"))} className={ITEM}>
            <IconEdit className="size-[18px] text-ink-soft" aria-hidden />
            {t.editDetails}
          </DropdownMenuItem>
          {/* One account is signed in at a time: another one starts by signing this one out, which asks first. */}
          <DropdownMenuItem onClick={() => setConfirmSignOut(true)} className={ITEM}>
            <IconAccount className="size-[18px] text-ink-soft" aria-hidden />
            {t.otherAccount}
          </DropdownMenuItem>
          <DropdownMenuSeparator className="mx-1.5" />
          {/* The page over the whole width; the side menu comes back from the toolbar (DashboardLayout). */}
          <DropdownMenuItem onClick={() => window.dispatchEvent(new Event(FOCUS_TOGGLE_EVENT))} className={`${ITEM} hidden md:flex`}>
            <IconExpand className="size-[18px] text-ink-soft" aria-hidden />
            {t.fullScreen}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={toggleLocale} className={ITEM}>
            <IconLanguage className="size-[18px] text-ink-soft" aria-hidden />
            <span lang={locale === "ar" ? "en" : "ar"}>{t.otherLanguage}</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={toggleScheme} className={ITEM}>
            {dark ? <IconSun className="size-[18px] text-ink-soft" aria-hidden /> : <IconMoon className="size-[18px] text-ink-soft" aria-hidden />}
            {dark ? t.toLight : t.toDark}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => window.dispatchEvent(new Event(SHORTCUTS_HELP_EVENT))} className={ITEM}>
            <IconKeyboard className="size-[18px] text-ink-soft" aria-hidden />
            {t.shortcuts}
          </DropdownMenuItem>
          <DropdownMenuSeparator className="mx-1.5" />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmSignOut(true)} className={ITEM}>
            <IconSignOut className="size-[18px] rtl:-scale-x-100" aria-hidden />
            {t.signOut}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SignOutConfirmDialog open={confirmSignOut} onClose={() => setConfirmSignOut(false)} returnFocusTo={triggerRef} />
    </>
  );
}
