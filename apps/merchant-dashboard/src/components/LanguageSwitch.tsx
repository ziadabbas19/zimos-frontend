import { IconLanguage } from "@/components/icons";
import { LanguagePicker } from "@/components/LanguagePicker";
import { cn } from "@store-builder/ui";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { LANGUAGES } from "@/i18n/languages";

const STRINGS = {
  en: { language: "Language" },
  ar: { language: "اللغة" },
} satisfies Messages;

/** The current language on a pill that opens the list of them all. Styled to match <ThemeToggle />. */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const { language } = useLocale();
  const t = useT(STRINGS);
  const name = LANGUAGES.find((option) => option.code === language)?.name;

  return (
    <LanguagePicker
      align="end"
      trigger={
        <button
          type="button"
          aria-label={`${t.language}: ${name}`}
          className={cn(
            "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-line bg-paper-raised px-3 text-sm font-medium text-ink-soft transition-colors hover:border-ink-soft hover:text-ink",
            className
          )}
        >
          <IconLanguage className="size-4" aria-hidden />
          <span lang={language}>{name}</span>
        </button>
      }
    />
  );
}
