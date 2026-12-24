import type { ReactNode } from "react";
import { toggleScheme, useAppearance } from "@store-builder/ui/appearance";
import { IconLanguage, IconMoon, IconSun } from "@/components/icons";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { otherLanguage: "العربية", switchLanguage: "Switch to Arabic", dark: "Dark", light: "Light", toDark: "Switch to dark mode", toLight: "Switch to light mode" },
  ar: { otherLanguage: "English", switchLanguage: "التبديل إلى الإنجليزية", dark: "داكن", light: "فاتح", toDark: "التبديل إلى الوضع الداكن", toLight: "التبديل إلى الوضع الفاتح" },
} satisfies Messages;

function LookButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="zimos-menu-row flex h-9.5 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[0.6875rem] px-2 text-[13px] font-medium text-ink ring-1 ring-line transition-[background-color,scale] duration-150 ring-inset hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 pointer-coarse:h-11 group-data-rail/menu:flex-none group-data-rail/menu:px-0 group-data-rail/menu:ring-0"
    >
      {children}
    </button>
  );
}

/**
 * The language and light or dark, side by side under settings and support at
 * the foot of the side menu; one over the other, icons only, when it is folded
 * to a rail. Each button says what it switches to. The phone menu has its own
 * pair (LanguageSwitch, ThemeToggle).
 */
export function SidebarLook() {
  const t = useT(STRINGS);
  const { locale, toggleLocale } = useLocale();
  const dark = useAppearance().look !== "light";
  const SchemeIcon = dark ? IconSun : IconMoon;

  return (
    <div data-slot="menu-look" className="mt-1.5 flex gap-1.5 group-data-rail/menu:mt-0 group-data-rail/menu:flex-col group-data-rail/menu:gap-0.5">
      <LookButton label={t.switchLanguage} onClick={toggleLocale}>
        <IconLanguage className="size-[18px] shrink-0 text-ink-soft" aria-hidden />
        <span lang={locale === "ar" ? "en" : "ar"} className="truncate group-data-rail/menu:hidden">
          {t.otherLanguage}
        </span>
      </LookButton>
      <LookButton label={dark ? t.toLight : t.toDark} onClick={toggleScheme}>
        <SchemeIcon className="size-[18px] shrink-0 text-ink-soft" aria-hidden />
        <span className="truncate group-data-rail/menu:hidden">{dark ? t.light : t.dark}</span>
      </LookButton>
    </div>
  );
}
