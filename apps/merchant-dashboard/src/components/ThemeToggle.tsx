import { ThemeToggle as SharedThemeToggle } from "@store-builder/ui/appearance";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { toLight: "Switch to light mode", toDark: "Switch to dark mode" },
  ar: { toLight: "التبديل إلى الوضع الفاتح", toDark: "التبديل إلى الوضع الداكن" },
} satisfies Messages;

/**
 * The toolbar's sun / moon switch, shared with the platform console
 * (packages/ui/src/appearance/ThemeToggle.tsx), named in the dashboard's language.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useT(STRINGS);
  return <SharedThemeToggle className={className} toLight={t.toLight} toDark={t.toDark} />;
}
