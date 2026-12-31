import type { PageTree } from "@store-builder/api-client";
import { Sheet } from "@/components/Sheet";
import { useLocale, useT } from "@/i18n/LocaleContext";
import { starterPlan, type UiStepType } from "../funnelAdapter";
import { READY_LOOKS } from "../starterNames";
import { StarterCard } from "../StarterPicture";
import { STEP_PAGE_STRINGS } from "./strings";

/** Whether a step of this type has ready pages to choose from; any other has the one page it starts with. */
export const hasReadyPages = (type: UiStepType) => type === "landing" || type === "sales";

/** «صفحات جاهزة» inside a step's page: every ready landing page as a picture; one tap puts it on the page. */
export function ReadyPagesSheet({ open, onOpenChange, replaces, onPick }: { open: boolean; onOpenChange: (open: boolean) => void; /** The page has something on it already. */ replaces: boolean; onPick: (tree: PageTree) => void }) {
  const t = useT(STEP_PAGE_STRINGS);
  const { locale } = useLocale();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t.readyPages} description={replaces ? t.readyReplaces : undefined} size="lg">
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {READY_LOOKS.map((id) => {
          return (
            <li key={id} className="min-w-0">
              <StarterCard
                id={id}
                locale={locale}
                // Named after the whole funnel, checkout and all, in the wizard; here it is one page.
                name={id === "cod-single" ? t.readyOne : undefined}
                onPick={() => {
                  onPick(starterPlan(id, locale).steps[0].tree);
                  onOpenChange(false);
                }}
              />
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
