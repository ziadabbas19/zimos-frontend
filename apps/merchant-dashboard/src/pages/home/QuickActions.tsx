import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@store-builder/ui";
import { IconSliders } from "@/components/icons";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useHomeShortcuts } from "@/lib/homeShortcuts";
import { useKnownWorkCounts } from "@/lib/workCounts";
import { DEFAULT_SHORTCUT_IDS, shortcutsOf, type ShortcutBadge } from "@/pages/home/shortcutCatalog";
import { fmt, useLocale, useT, type Messages } from "@/i18n/LocaleContext";

// Its own chunk, with the drag library: nothing of it loads until someone customizes the row.
const CustomizeShortcutsDialog = lazy(() =>
  import("@/pages/home/CustomizeShortcutsDialog").then((module) => ({ default: module.CustomizeShortcutsDialog }))
);

const STRINGS = {
  en: {
    title: "Shortcuts",
    customize: "Customize",
    customizeLabel: "Customize shortcuts",
    empty: "No shortcuts here. Customize to add the pages you use most.",
    waiting: "{count} waiting",
  },
  ar: {
    title: "اختصارات",
    customize: "تخصيص",
    customizeLabel: "تخصيص الاختصارات",
    empty: "لا توجد اختصارات هنا. خصّص الصف لإضافة الصفحات التي تستخدمها أكثر.",
    waiting: "{count} في الانتظار",
  },
} satisfies Messages;

/**
 * The things a merchant does most, one tap from the home page, in the order
 * this member arranged them (lib/homeShortcuts); a member who never did sees
 * the default row. A shortcut is left out when the role cannot open the page
 * it leads to or, by the server's word, the plan does not hold it.
 */
export function QuickActions({ awaiting }: { awaiting: number | null }) {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const permissions = currentWorkspace?.permissions;
  const { answer, hint } = useHomeShortcuts(workspaceId, user?.id);
  const counts = useKnownWorkCounts(workspaceId);
  const [editor, setEditor] = useState({ open: false, opened: 0 });

  const actions = shortcutsOf(answer?.shortcuts ?? hint ?? DEFAULT_SHORTCUT_IDS, { permissions, available: answer?.available });
  const countOf = (badge: ShortcutBadge | undefined) =>
    badge === "awaiting" ? awaiting : badge === "reviews" ? counts.reviews : badge === "unread" ? counts.unread : null;

  return (
    <div className="mt-10">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 data-slot="part-title" className="text-lg font-semibold text-ink">
          {t.title}
        </h2>
        {answer && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label={t.customizeLabel}
            className="h-9 text-[13px] text-ink-soft pointer-coarse:h-11"
            onClick={() => setEditor((current) => ({ open: true, opened: current.opened + 1 }))}
          >
            <IconSliders className="size-3.5" aria-hidden />
            {t.customize}
          </Button>
        )}
      </div>
      <nav aria-label={t.title} className="mt-3">
        {actions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-ink-soft">{t.empty}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {actions.map(({ id, to, icon: Icon, primary, badge, title }) => {
              const count = countOf(badge);
              return (
                <li key={id}>
                  <Link
                    to={to}
                    className={
                      primary
                        ? "quick-action flex h-full min-h-12 items-center gap-2.5 rounded-xl bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                        : "quick-action flex h-full min-h-12 items-center gap-2.5 rounded-xl border border-line bg-paper-raised px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-primary/50"
                    }
                  >
                    <Icon className={primary ? "size-[18px] shrink-0" : "size-[18px] shrink-0 text-ink-soft"} strokeWidth={1.75} aria-hidden />
                    <span className="min-w-0 flex-1 leading-tight">{title[locale]}</span>
                      {count !== null && count > 0 && (
                        <span className="rounded-full bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-accent-dark" title={fmt(t.waiting, { count })}>
                          {count}
                        </span>
                      )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
      {answer && workspaceId && editor.opened > 0 && (
        <Suspense fallback={null}>
          {/* A new key per opening: it starts from the row as it is now. */}
          <CustomizeShortcutsDialog
            key={editor.opened}
            open={editor.open}
            onOpenChange={(open) => setEditor((current) => ({ ...current, open }))}
            workspaceId={workspaceId}
            answer={answer}
            permissions={permissions}
          />
        </Suspense>
      )}
    </div>
  );
}
