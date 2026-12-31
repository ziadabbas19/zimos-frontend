import { useLocale, useT } from "@/i18n/LocaleContext";
import type { StarterTemplateId } from "../funnelAdapter";
import { READY_LOOKS } from "../starterNames";
import { StarterCard } from "../StarterPicture";
import { FUNNEL_LIST_STRINGS } from "./funnelListStrings";

/** The ready funnels under the list, each as a picture of its page: a press starts a new funnel on that one. */
export function ReadyFunnels({ onPick }: { onPick: (id: StarterTemplateId) => void }) {
  const t = useT(FUNNEL_LIST_STRINGS);
  const { locale } = useLocale();
  return (
    <section aria-labelledby="ready-funnels" className="mt-8 min-w-0">
      <h2 id="ready-funnels" className="mb-3 font-display text-lg leading-7 font-semibold text-ink">
        {t.ready}
      </h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {READY_LOOKS.map((id) => (
          <li key={id} className="min-w-0">
            <StarterCard id={id} locale={locale} onPick={() => onPick(id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
