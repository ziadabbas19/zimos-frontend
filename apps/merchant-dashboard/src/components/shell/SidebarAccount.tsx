import { IconSignOut } from "@/components/icons";
import { SignOutButton } from "@/components/SignOutButton";
import { ViewLink } from "@/components/ViewLink";
import { Avatar } from "@/components/shell/Avatar";
import { useAccountCard } from "@/components/shell/useAccountCard";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { signOut: "Sign out" },
  ar: { signOut: "تسجيل الخروج" },
} satisfies Messages;

/**
 * Who is signed in and as what, standing at the foot of the side menu while
 * the list scrolls above it: the card opens the settings, the button beside
 * it signs out (and asks first).
 */
export function SidebarAccount() {
  const t = useT(STRINGS);
  const { name, letter, role } = useAccountCard();
  if (!name) return null;

  return (
    <div data-slot="menu-account" className="zimos-menu-foot flex shrink-0 items-center gap-1 border-t border-line p-2.5 group-data-rail/menu:justify-center">
      <ViewLink
        to="/settings"
        title={name}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1.5 text-start group-data-rail/menu:flex-none transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none"
      >
        <Avatar letter={letter} className="size-[34px] text-sm" />
        <span className="min-w-0 flex-1 group-data-rail/menu:sr-only">
          <span className="block truncate text-[13.5px] leading-5 font-semibold text-ink ltr:text-left rtl:text-right" dir="auto">
            {name}
          </span>
          {role && <span className="block truncate text-xs leading-4 text-ink-soft">{role}</span>}
        </span>
      </ViewLink>
      <SignOutButton
        label={t.signOut}
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-danger transition-colors hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none pointer-coarse:size-11 group-data-rail/menu:hidden"
      >
        <IconSignOut className="size-[18px] rtl:-scale-x-100" aria-hidden />
      </SignOutButton>
    </div>
  );
}
