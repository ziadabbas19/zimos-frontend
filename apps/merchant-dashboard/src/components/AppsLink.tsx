import { IconApps, IconCaretRight } from "@/components/icons";
import { ViewLink } from "@/components/ViewLink";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { NAV_LABELS } from "@/lib/navigation";

const STRINGS = {
  en: { where: "{name}: in {apps}" },
  ar: { where: "{name}: في {apps}" },
} satisfies Messages;

/**
 * One line on a page whose connections became apps (lib/features APPS_ENABLED):
 * a member who looks for them where they were is taken to the library.
 */
export function AppsLink({ to, label }: { to: string; label: string }) {
  const t = useT(STRINGS);
  const navLabels = useT(NAV_LABELS);
  return (
    <ViewLink
      to={to}
      data-slot="apps-link"
      className="flex min-h-11 items-center gap-2.5 rounded-[var(--radius)] border border-line bg-paper-raised px-3 py-2 text-[13px] leading-5 font-medium text-ink transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none"
    >
      <IconApps className="size-[18px] shrink-0 text-primary" strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 flex-1">{fmt(t.where, { name: label, apps: navLabels.apps })}</span>
      <IconCaretRight className="size-3.5 shrink-0 text-ink-soft rtl:-scale-x-100" aria-hidden />
    </ViewLink>
  );
}
