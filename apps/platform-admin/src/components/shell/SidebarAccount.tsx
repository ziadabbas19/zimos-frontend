import { useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { SignOutDialog } from "@/components/SignOutDialog";
import { Avatar } from "@/components/shell/AccountMenu";
import { useAuth } from "@/context/AuthContext";
import { useT } from "@/i18n/LocaleContext";
import { SHELL_STRINGS } from "@/lib/shellStrings";

/**
 * Who is signed in, standing at the foot of the side menu while the list
 * scrolls above it, with sign out beside the name (it asks first). The
 * merchant dashboard's card, class for class; a console account has no page
 * of its own, so here the card is not a link.
 */
export function SidebarAccount() {
  const { user } = useAuth();
  const t = useT(SHELL_STRINGS);
  const [confirm, setConfirm] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const name = user?.fullName || user?.email || "Admin";

  return (
    <div data-slot="menu-account" className="zimos-menu-foot flex shrink-0 items-center gap-1 border-t border-line p-2.5 group-data-rail/menu:justify-center">
      <div title={name} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1.5 text-start group-data-rail/menu:flex-none">
        <Avatar letter={(Array.from(name.trim())[0] ?? "?").toLocaleUpperCase()} className="size-[34px] text-sm" />
        <span className="min-w-0 flex-1 group-data-rail/menu:sr-only">
          <span className="block truncate text-[13.5px] leading-5 font-semibold text-ink" dir="auto">
            {name}
          </span>
          <span className="block truncate text-xs leading-4 text-ink-soft">{t.platformAdmin}</span>
        </span>
      </div>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-label={t.signOut}
        title={t.signOut}
        onClick={() => setConfirm(true)}
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-danger transition-colors hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none pointer-coarse:size-11 group-data-rail/menu:hidden"
      >
        <LogOut className="size-[18px] rtl:-scale-x-100" aria-hidden />
      </button>
      {confirm && (
        <SignOutDialog
          onClose={() => {
            setConfirm(false);
            button.current?.focus();
          }}
        />
      )}
    </div>
  );
}
