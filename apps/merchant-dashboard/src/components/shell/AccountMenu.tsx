import { useRef, useState } from "react";
import { Languages, Maximize2, Moon, Sun } from "lucide-react";
import { toggleScheme, useAppearance } from "@store-builder/ui/appearance";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@store-builder/ui";
import { IconCaretDown, IconKeyboard, IconSettings, IconSignOut } from "@/components/icons";
import { FOCUS_TOGGLE_EVENT, SHORTCUTS_HELP_EVENT } from "@/components/KeyboardShortcuts";
import { SignOutConfirmDialog } from "@/components/SignOutButton";
import { Avatar } from "@/components/shell/Avatar";
import { useAccountCard } from "@/components/shell/useAccountCard";
import { useAuth } from "@/context/AuthContext";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { useViewNavigate } from "@/lib/viewTransition";
import { useGuardedLeave } from "@/lib/useUnsavedGuard";

const STRINGS = {
  en: {
    accountMenu: "Account menu",
    settings: "Settings",
    fullScreen: "Hide the side menu",
    otherLanguage: "العربية",
    toDark: "Dark mode",
    toLight: "Light mode",
    shortcuts: "Keyboard shortcuts",
    signOut: "Sign out",
  },
  ar: {
    accountMenu: "قائمة الحساب",
    settings: "الإعدادات",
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
 * Who is signed in, at the end of the toolbar. The avatar opens the account
 * menu: settings, then what is set once and left — full screen, the language,
 * light or dark (the toolbar keeps only what is used all day) — the keyboard
 * shortcuts and sign out. From `xl` up it is a
 * capsule with the name and the role in the open store beside the avatar.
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
              className="zimos-tool flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-[0.875rem] px-1.5 transition-[background-color,scale] duration-150 hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.97] aria-expanded:bg-paper-sunken motion-reduce:transition-none motion-reduce:active:scale-100 xl:pe-2.5"
            />
          }
        >
          <Avatar letter={letter} className="size-8 text-sm" />
          {/* On a wide screen the capsule says whose account this is without being opened. */}
          <span className="hidden max-w-36 min-w-0 text-start xl:block">
            <span className="block truncate text-[13px] leading-4 font-semibold text-ink" dir="auto">
              {userLabel}
            </span>
            {role && <span className="mt-0.5 block truncate text-[11.5px] leading-4 text-ink-soft">{role}</span>}
          </span>
          <IconCaretDown className="hidden size-3.5 shrink-0 text-ink-soft xl:block" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="bottom" align="end" sideOffset={10} className="min-w-64 rounded-[1.125rem] p-1.5">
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
          </div>
          <DropdownMenuSeparator className="mx-1.5" />
          <DropdownMenuItem onClick={() => leave(() => navigate("/settings"))} className={ITEM}>
            <IconSettings className="size-[18px] text-ink-soft" aria-hidden />
            {t.settings}
          </DropdownMenuItem>
          {/* The page over the whole width; the side menu comes back from the toolbar (DashboardLayout). */}
          <DropdownMenuItem onClick={() => window.dispatchEvent(new Event(FOCUS_TOGGLE_EVENT))} className={`${ITEM} hidden md:flex`}>
            <Maximize2 className="size-[18px] text-ink-soft" aria-hidden />
            {t.fullScreen}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={toggleLocale} className={ITEM}>
            <Languages className="size-[18px] text-ink-soft" aria-hidden />
            <span lang={locale === "ar" ? "en" : "ar"}>{t.otherLanguage}</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={toggleScheme} className={ITEM}>
            {dark ? <Sun className="size-[18px] text-ink-soft" aria-hidden /> : <Moon className="size-[18px] text-ink-soft" aria-hidden />}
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
