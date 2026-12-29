import { catalogCountProducts } from "@store-builder/api-client";
import { Card, cn } from "@store-builder/ui";
import { IconMessage, IconPackageX, IconSuccess, type IconComponent } from "@/components/icons";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useKnownWorkCounts } from "@/lib/workCounts";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { pluralOf } from "@/lib/plural";

const STRINGS = {
  en: {
    title: "Needs you today",
    confirm_one: "order to confirm",
    confirm_other: "orders to confirm",
    out_one: "product out of stock",
    out_other: "products out of stock",
    unread_one: "unread message",
    unread_other: "unread messages",
  },
  ar: {
    title: "يحتاج إليك اليوم",
    confirm_one: "طلب بانتظار التأكيد",
    confirm_two: "طلبان بانتظار التأكيد",
    confirm_few: "طلبات بانتظار التأكيد",
    confirm_other: "طلبًا بانتظار التأكيد",
    out_one: "منتج نفد مخزونه",
    out_two: "منتجان نفد مخزونهما",
    out_few: "منتجات نفد مخزونها",
    out_other: "منتجًا نفد مخزونه",
    unread_one: "رسالة غير مقروءة",
    unread_two: "رسالتان غير مقروءتين",
    unread_few: "رسائل غير مقروءة",
    unread_other: "رسالة غير مقروءة",
  },
} satisfies Messages;

/**
 * What waits for the merchant, first on Home: orders to confirm, products
 * nobody can buy, messages not read. The orders and the messages are the
 * menu's own counts, already read by the shell. Each line opens its list; with
 * nothing waiting the card takes no room.
 */
export function NeedsYou({ className }: { className?: string }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const counts = useKnownWorkCounts(workspaceId);
  // A role that can't read the catalog has no line for it.
  const out = useAsync(() => catalogCountProducts(apiClient, workspaceId, { status: "active", stock: "out" }).then((r) => r.count).catch(() => null), [workspaceId]);

  const lines: { id: "confirm" | "out" | "unread"; count: number | null; to: string; icon: IconComponent }[] = [
    { id: "confirm", count: counts.toConfirm, to: "/confirmation-queue", icon: IconSuccess },
    { id: "out", count: out.data, to: "/catalog?tab=active&stock=out", icon: IconPackageX },
    { id: "unread", count: counts.unread, to: "/inbox", icon: IconMessage },
  ];
  const waiting = lines.filter((line) => (line.count ?? 0) > 0);
  if (waiting.length === 0) return null;

  return (
    <Card role="region" aria-label={t.title} data-slot="needs-you" className={cn("gap-0 p-4 sm:p-5", className)}>
      <h2 className="text-base font-semibold text-ink">{t.title}</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {waiting.map(({ id, count, to, icon: Glyph }) => (
          <li key={id} className="min-w-0">
            <ViewLink
              to={to}
              className="flex min-h-14 items-center gap-3 rounded-xl bg-paper-sunken px-3.5 py-2.5 text-sm text-ink transition-colors duration-150 hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
            >
              <Glyph aria-hidden className="size-5 shrink-0 text-ink-soft" />
              <span className="min-w-0">
                <b className="me-1.5 text-lg font-semibold tabular-nums">{formatCount(count)}</b>
                {pluralOf(t, id, count ?? 0)}
              </span>
            </ViewLink>
          </li>
        ))}
      </ul>
    </Card>
  );
}
