import { useId, type ReactNode } from "react";
import { cn } from "@store-builder/ui";
import { IconQuestions } from "@/components/icons";
import { TriggerPopover } from "@/components/TriggerPopover";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { label: "What is this?" },
  ar: { label: "ما هذا؟" },
} satisfies Messages;

/**
 * A question mark beside a title that holds its explanation, so the page shows
 * names and numbers and the rest is there for whoever asks. It opens on hover,
 * a press or the keyboard; a screen reader hears the text with the button.
 *
 * Only for explaining. A figure, a date, a warning or what to do next stays on
 * the page itself.
 */
export function HelpMark({ children, className }: { children: ReactNode; className?: string }) {
  const t = useT(STRINGS);
  const id = useId();
  return (
    <>
      <TriggerPopover
        label={t.label}
        openOnHover
        className="max-w-72 min-w-0 px-3 py-2.5 text-[13px] leading-5 text-pretty"
        trigger={
          <button
            type="button"
            aria-label={t.label}
            aria-describedby={id}
            data-slot="help-mark"
            // Small to look at; the area that answers a finger is 44px.
            className={cn(
              "relative inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors after:absolute after:-inset-3 after:content-[''] hover:text-primary focus-visible:outline-2 focus-visible:outline-primary print:hidden",
              className
            )}
          >
            <IconQuestions className="size-4" aria-hidden />
          </button>
        }
      >
        {children}
      </TriggerPopover>
      <span id={id} hidden>
        {children}
      </span>
    </>
  );
}
