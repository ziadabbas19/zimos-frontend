import { IconLanguage } from "@/components/icons";
import { cn } from "@store-builder/ui";
import { useLocale, useT } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { switchTo: "Switch to Arabic" },
  ar: { switchTo: "التبديل إلى الإنجليزية" },
};

/**
 * "عربي" / "EN" toggle — shows the language you would switch *to*.
 * Styled to match <ThemeToggle />: a bordered pill on the raised surface.
 * `segmented` is the toolbar's: both languages in one track, the current one lifted.
 */
export function LanguageSwitch({
  className = "",
  segmented = false,
}: {
  className?: string;
  segmented?: boolean;
}) {
  const { locale, toggleLocale } = useLocale();
  const t = useT(STRINGS);
  const target = locale === "ar" ? "EN" : "عربي";

  if (segmented) {
    return (
      <button
        type="button"
        onClick={toggleLocale}
        aria-label={t.switchTo}
        title={t.switchTo}
        className={cn(
          "inline-flex h-9.5 shrink-0 cursor-pointer items-center gap-0.5 rounded-xl bg-paper-sunken p-[3px] text-[12.5px] font-semibold text-ink-soft focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:h-11",
          className
        )}
      >
        {(["ar", "en"] as const).map((language) => (
          <span
            key={language}
            lang={language}
            aria-hidden
            className={cn(
              "flex h-full min-w-8 items-center justify-center rounded-[0.5625rem] px-1.5 transition-colors motion-reduce:transition-none",
              language === locale && "bg-paper-raised text-ink shadow-[0_1px_2px_rgb(15_23_42/0.12)]"
            )}
          >
            {language === "ar" ? "ع" : "EN"}
          </span>
        ))}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleLocale}
      aria-label={t.switchTo}
      title={t.switchTo}
      className={cn(
        "cursor-pointer inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-line bg-paper-raised px-3 text-sm font-medium text-ink-soft transition-colors hover:border-ink-soft hover:text-ink",
        className
      )}
    >
      <IconLanguage className="size-4" aria-hidden />
      <span lang={locale === "ar" ? "en" : "ar"}>{target}</span>
    </button>
  );
}
