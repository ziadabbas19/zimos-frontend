import { useState, type ReactElement } from "react";
import { cn } from "@store-builder/ui";
import { IconCheck } from "@/components/icons";
import { TriggerPopover, type TriggerPopoverProps } from "@/components/TriggerPopover";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { LANGUAGES } from "@/i18n/languages";

const STRINGS = {
  en: { title: "Select language" },
  ar: { title: "اختر اللغة" },
} satisfies Messages;

/**
 * Every language the dashboard can be read in, opened from `trigger`: each by
 * its own name, so it is found by someone who cannot read the current one,
 * with its name in the current one beside it.
 */
export function LanguagePicker({ trigger, side, align = "start" }: { trigger: ReactElement } & Pick<TriggerPopoverProps, "side" | "align">) {
  const t = useT(STRINGS);
  const { language, setLanguage, intlLocale } = useLocale();
  const [open, setOpen] = useState(false);
  const names = new Intl.DisplayNames([intlLocale], { type: "language" });

  return (
    <TriggerPopover label={t.title} trigger={trigger} open={open} onOpenChange={setOpen} side={side} align={align} className="flex max-h-[min(24rem,70vh)] w-64 flex-col p-1.5">
      <p className="px-2.5 pt-1.5 pb-2 text-[13px] font-semibold text-ink">{t.title}</p>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {LANGUAGES.map(({ code, name }) => {
          const chosen = code === language;
          return (
            <button
              key={code}
              type="button"
              aria-pressed={chosen}
              onClick={() => {
                setLanguage(code);
                setOpen(false);
              }}
              className={cn(
                "flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-sm text-ink hover:bg-paper-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11",
                chosen && "bg-primary-soft font-semibold text-primary hover:bg-primary-soft"
              )}
            >
              <bdi lang={code}>{name}</bdi>
              {!chosen && <span className="ms-auto truncate text-xs text-ink-soft">{names.of(code)}</span>}
              {chosen && <IconCheck className="ms-auto size-4 shrink-0" aria-hidden />}
            </button>
          );
        })}
      </div>
    </TriggerPopover>
  );
}
