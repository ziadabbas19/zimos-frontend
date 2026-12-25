import type { ComponentPropsWithRef } from "react";
import { cn } from "@store-builder/ui";
import { toggleScheme, useAppearance } from "@store-builder/ui/appearance";
import { AssistantMark } from "@/components/help/AssistantMark";
import { closeAssistant, openAssistant, useAssistantOpen, warmAssistant } from "@/components/help/assistantOpen";
import { IconQuestions, IconLanguage, IconMoon, IconSun } from "@/components/icons";
import { LanguagePicker } from "@/components/LanguagePicker";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { HELP_CHAT_ENABLED } from "@/lib/features";

const STRINGS = {
  en: { language: "Language", toDark: "Switch to dark mode", toLight: "Switch to light mode", assistant: "Zimos assistant" },
  ar: { language: "اللغة", toDark: "التبديل إلى الوضع الداكن", toLight: "التبديل إلى الوضع الفاتح", assistant: "مساعد زيموس" },
} satisfies Messages;

/** An equal share of the row, a hairline before each but the first; on the rail they stand one over the other with none. */
const CELL = "flex min-w-0 flex-1 justify-center border-s border-line first:border-s-0 group-data-rail/menu:flex-none group-data-rail/menu:border-s-0";
const TOOL =
  "zimos-menu-row group flex size-9.5 cursor-pointer items-center justify-center rounded-[0.6875rem] text-ink-soft transition-[background-color,color,scale] duration-150 hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.94] aria-expanded:bg-paper-sunken aria-expanded:text-ink motion-reduce:transition-none motion-reduce:active:scale-100 pointer-coarse:size-11";

function Tool({ label, className, ...props }: { label: string } & ComponentPropsWithRef<"button">) {
  return <button type="button" aria-label={label} title={label} className={cn(TOOL, className)} {...props} />;
}

/**
 * The last line of the side menu, small icons with a hairline between them:
 * support, the language, light or dark, and the assistant, whose conversation
 * is HelpChat's. The phone menu has its own (LanguageSwitch, ThemeToggle).
 */
export function SidebarTools({ support }: { support?: { to: string; label: string; current: boolean } }) {
  const t = useT(STRINGS);
  const dark = useAppearance().look !== "light";
  const talking = useAssistantOpen();
  const SchemeIcon = dark ? IconSun : IconMoon;

  return (
    <div
      data-slot="menu-tools"
      className="-mx-2.5 mt-1.5 -mb-0.5 flex items-center border-t border-line px-1 pt-2 group-data-rail/menu:mx-0 group-data-rail/menu:mt-0 group-data-rail/menu:mb-0 group-data-rail/menu:flex-col group-data-rail/menu:gap-0.5 group-data-rail/menu:border-t-0 group-data-rail/menu:p-0"
    >
      {support && (
        <div className={CELL}>
          <ViewLink to={support.to} aria-label={support.label} title={support.label} aria-current={support.current ? "page" : undefined} className={cn(TOOL, support.current && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground")}>
            <IconQuestions className="size-5" aria-hidden />
          </ViewLink>
        </div>
      )}
      <div className={CELL}>
        <LanguagePicker
          side="top"
          trigger={
            <Tool label={t.language}>
              <IconLanguage className="size-5" aria-hidden />
            </Tool>
          }
        />
      </div>
      <div className={CELL}>
        <Tool label={dark ? t.toLight : t.toDark} onClick={toggleScheme}>
          <SchemeIcon className="size-5" aria-hidden />
        </Tool>
      </div>
      {HELP_CHAT_ENABLED && (
        <div className={CELL}>
          <Tool label={t.assistant} aria-expanded={talking} onClick={talking ? closeAssistant : openAssistant} onPointerEnter={warmAssistant} onFocus={warmAssistant}>
            <AssistantMark faceOnly className="h-6 w-auto" />
          </Tool>
        </div>
      )}
    </div>
  );
}
