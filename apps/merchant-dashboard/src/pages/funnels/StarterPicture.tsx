import { cn } from "@store-builder/ui";
import { ReadyPicture } from "@/components/ReadyPicture";
import { textIn, type Locale } from "@/i18n/LocaleContext";
import { STARTER_TEMPLATE_TEXT } from "./starterNames";
import type { StarterTemplateId } from "./funnelAdapter";

/** The top of a ready funnel's first page, as the storefront draws it (public/sections/funnels); the blank funnel has none. */
export function StarterPicture({ id, locale, className }: { id: StarterTemplateId; locale: Locale; className?: string }) {
  if (id === "blank") return null;
  return <ReadyPicture src={`/sections/funnels/${locale === "ar" ? "ar" : "en"}/${id}.webp`} className={cn("aspect-[4/3]", className)} />;
}

/** A ready funnel to press: its picture over its name. `name` is said in place of the funnel's own where only its page is meant. */
export function StarterCard({ id, locale, name, onPick }: { id: StarterTemplateId; locale: Locale; name?: string; onPick: () => void }) {
  return (
    <button
      type="button"
      data-slot="library-card"
      onClick={onPick}
      className="zimos-library-card flex h-full w-full cursor-pointer flex-col rounded-[1.25rem] bg-paper-raised p-2 text-start ring-1 ring-line transition-[scale,box-shadow] duration-[var(--dur-fade)] ease-[var(--ease-out)] hover:shadow-[var(--shadow-raised)] hover:ring-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.97] motion-reduce:transition-none"
    >
      <StarterPicture id={id} locale={locale} />
      <span className="block min-w-0 px-1.5 py-2 text-sm leading-5 font-medium text-ink">{name ?? textIn(STARTER_TEMPLATE_TEXT, locale)[id].name}</span>
    </button>
  );
}
