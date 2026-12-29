import { useMemo, type ReactNode } from "react";
import { cn } from "@store-builder/ui";
import { liveGetCount, type LiveCount } from "@store-builder/api-client";
import { COUNTRY_AT, GOVERNORATE_AT } from "@/components/board/globeData";
import { ViewLink } from "@/components/ViewLink";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useVisibleInterval } from "@/lib/useVisibleInterval";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { countryName } from "@/lib/webAnalytics";
import { governorateName } from "@/pages/analytics/visitors/visitorsStrings";
import { LiveGlobe, type LivePoint } from "./LiveGlobe";
import "./liveHead.css";

const STRINGS = {
  en: { live: "Live visitors" },
  ar: { live: "الزوار الآن" },
} satisfies Messages;

/** As often as the realtime page asks. */
export const LIVE_EVERY_MS = 10_000;

/** Held at the controls' height while they are on their way, so nothing under them moves. */
const ROW = "flex min-h-9 flex-wrap items-center gap-2 pointer-coarse:min-h-11";

const NOBODY: LiveCount["places"] = [];

/**
 * The head of Home: the period and what it is read for (`children`), then
 * `beside` and how many are on the store at this moment, and behind them the
 * globe with a light on each place they are in. The count and what it stands
 * beside go to a new line together, so it never has a line to itself.
 * The count opens the realtime page. It is read again every ten seconds while
 * the tab is in view; a count that could not be read is not shown, because an
 * old number under a live dot would be a lie. On a server from before the count
 * the head is the period alone.
 */
export function LiveHead({ children, beside }: { children?: ReactNode; beside?: ReactNode }) {
  const t = useT(STRINGS);
  const { locale, intlLocale } = useLocale();
  const workspaceId = useWorkspaceId();
  const live = useAsync(() => liveGetCount(apiClient, workspaceId), [workspaceId]);
  useVisibleInterval(() => void live.refresh({ silent: true }), LIVE_EVERY_MS);

  const now = live.error ? null : live.data;
  const places = now?.places ?? NOBODY;
  const points = useMemo<LivePoint[]>(
    () =>
      places.flatMap(({ country, governorate, visitors }) => {
        const city = governorate ? GOVERNORATE_AT[governorate] : undefined;
        const at = city ?? COUNTRY_AT[country];
        const name = city ? governorateName(governorate, locale) : countryName(country, intlLocale);
        return at ? [{ key: `${country}:${governorate ?? ""}`, at, name, visitors }] : [];
      }),
    [places, locale, intlLocale]
  );

  if (live.error && !live.data) {
    return (
      <div className={ROW}>
        {children}
        {beside}
      </div>
    );
  }
  const count = now?.activeVisitors ?? 0;
  return (
    <div className={cn("live-head", ROW)} data-slot="live-head">
      <LiveGlobe points={points} />
      {children}
      <div className="flex flex-wrap items-center gap-2">
        {beside}
        {now && (
          <ViewLink
            to="/analytics/realtime"
            className="inline-flex h-9 items-center gap-2 rounded-[0.5rem] border border-line bg-paper-raised px-3 text-sm font-medium text-ink hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:h-11"
          >
            <span aria-hidden data-live={count > 0 ? "" : undefined} className="relative flex size-2.5 shrink-0">
              {count > 0 && <span className="absolute inset-0 animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />}
              <span className={cn("relative size-2.5 rounded-full", count > 0 ? "bg-success" : "bg-line-strong")} />
            </span>
            <span>
              {t.live} <bdi className="ms-0.5 font-semibold tabular-nums">{formatCount(count)}</bdi>
            </span>
          </ViewLink>
        )}
      </div>
    </div>
  );
}
