import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button, cn } from "@store-builder/ui";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { IconButton } from "@/components/IconButton";
import { ChipRow, ListToolbar } from "@/components/list";
import { PageHeader } from "@/components/PageHeader";
import { NavBadge } from "@/components/shell/NavBadge";
import { ViewLink } from "@/components/ViewLink";
import { IconApps, IconSearch, IconSettings, IconVerified } from "@/components/icons";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, textIn, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { hasPermission } from "@/lib/permissions";
import { useKnownWorkCounts } from "@/lib/workCounts";
import { matchesFolded } from "@/pages/offers/hub/foldText";
import { useOfferNumbers } from "@/pages/offers/hub/useOfferNumbers";
import { APP_CATEGORIES, type AppCategory, type StoreApp } from "./appCatalog";
import { AppMark } from "./AppMark";
import { AppStateMark } from "./AppState";
import { APP_STRINGS } from "./appStrings";
import { AppTypes, type AppType } from "./AppTypes";
import { useAppLibrary, type AppState } from "./useAppLibrary";
import { useInstall } from "./useInstall";

const STRINGS = {
  en: {
    search: "Search the apps",
    placeholder: "Search: Bosta, pixel, Google Sheets…",
    sections: "Sections",
    all: "All",
    mine: "Installed",
    noneTitle: "No app by that name",
    noneBody: "Try another word. Anything that can receive a web address connects through “Any other app”.",
    emptyTitle: "Nothing here yet",
    emptyBody: "Show all the apps and install what you need.",
    reset: "Show all apps",
    options: "{name}: settings",
  },
  ar: {
    search: "ابحث في التطبيقات",
    placeholder: "ابحث: بوسطة، بيكسل، شيت…",
    sections: "الأقسام",
    all: "الكل",
    mine: "المثبّتة",
    noneTitle: "لا يوجد تطبيق بهذا الاسم",
    noneBody: "جرّب كلمة أخرى. أي نظام يستقبل البيانات على رابط يمكن ربطه من «أي تطبيق آخر».",
    emptyTitle: "لا يوجد شيء هنا بعد",
    emptyBody: "اعرض كل التطبيقات وثبّت ما تحتاجه.",
    reset: "عرض كل التطبيقات",
    options: "إعدادات {name}",
  },
} satisfies Messages;

type Shown = "all" | "mine" | AppCategory;
/** An app with nothing to connect counts with the installed ones. */
const isMine = (state: AppState) => state !== "none";

/**
 * Apps: everything the store can connect or add. The kinds are a list down the
 * side (a row of chips on a phone), the search stands over the apps, and each
 * app is its mark first. What is here is here alone: its row, tab or section
 * elsewhere is gone while the library is on (lib/navigation, settingsSections).
 *
 * The kind is in the address (?type=shipping), so the screens that used to
 * hold these connections link to theirs.
 */
export function AppsPage() {
  const t = useT(STRINGS);
  const said = useT(APP_STRINGS);
  const { locale } = useLocale();
  const { apps, stateOf, connections } = useAppLibrary();
  const { currentWorkspace } = useWorkspace();
  const numbers = useOfferNumbers(currentWorkspace?.id, hasPermission(currentWorkspace?.permissions, "products.view"));
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState("");

  // Only the kinds with something in them for this member.
  const sections = APP_CATEGORIES.filter((section) => apps.some((app) => app.category === section.id));
  const asked = params.get("type");
  const chosen: Shown = asked === "mine" ? "mine" : (sections.find((section) => section.id === asked)?.id ?? "all");
  // A search looks everywhere: the kind chosen before it would only hide what it finds.
  const searching = q.trim() !== "";
  const picked: Shown = searching ? "all" : chosen;

  const matching = useMemo(
    () => apps.filter((app) => matchesFolded([app.name.en, app.name.ar, app.hint.en, app.hint.ar, ...(app.words ?? [])].join(" "), q)),
    [apps, q]
  ).filter((app) => (picked === "all" ? true : picked === "mine" ? isMine(stateOf(app)) : app.category === picked));
  const groups = sections.map((section) => ({ ...section, apps: matching.filter((app) => app.category === section.id) })).filter((section) => section.apps.length > 0);

  function show(type: Shown) {
    setQ("");
    setParams(type === "all" ? {} : { type }, { replace: true });
    // Another kind starts from its top, not from where the last one was left.
    window.scrollTo?.({ top: 0 });
  }

  const lead: AppType<Shown>[] = [
    { value: "all", label: t.all, icon: IconApps, count: apps.length },
    { value: "mine", label: t.mine, icon: IconVerified, count: apps.filter((app) => isMine(stateOf(app))).length },
  ];
  const types: AppType<Shown>[] = sections.map((section) => ({
    value: section.id,
    label: textIn(section.title, locale),
    icon: section.icon,
    count: apps.filter((app) => app.category === section.id).length,
  }));

  return (
    <div>
      <PageHeader title={said.title} description={said.description} />
      <div className="lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:items-start lg:gap-6">
        <AppTypes label={t.sections} lead={lead} types={types} value={picked} onChange={show} className="max-lg:hidden lg:sticky lg:top-24" />

        <div className="min-w-0">
          <ListToolbar
            search={{ value: q, onChange: setQ, placeholder: t.placeholder, label: t.search }}
            className={cn(
              "[&_[data-slot=list-search]]:h-13 [&_[data-slot=list-search]]:rounded-[var(--radius-card)] [&_[data-slot=list-search]]:shadow-[var(--shadow-card)]",
              "[&_input]:ps-3.5 [&_input]:text-base [&_[data-slot=list-search]>svg]:ms-5 [&_[data-slot=list-search]>svg]:size-5 [&_[data-slot=list-search]>svg]:text-primary"
            )}
          />
          <div className="mt-3 lg:hidden">
            <ChipRow label={t.sections} value={picked} onChange={show} items={[...lead, ...types].map(({ value, label }) => ({ value, label }))} />
          </div>

          <div className="mt-6">
            <DataState loading={connections.loading} error={connections.error} onRetry={() => void connections.refresh()}>
              {groups.length === 0 ? (
                <EmptyState
                  icon={<IconSearch aria-hidden />}
                  title={searching ? t.noneTitle : t.emptyTitle}
                  description={searching ? t.noneBody : t.emptyBody}
                  action={
                    <Button variant="outline" onClick={() => show("all")}>
                      {t.reset}
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-9">
                  {groups.map((group) => (
                    <section key={group.id} aria-labelledby={`apps-${group.id}`} className="min-w-0">
                      <h2 id={`apps-${group.id}`} className="mb-3.5 font-display text-lg leading-7 font-semibold text-ink">
                        {textIn(group.title, locale)}
                        {/* The period is named only where a card shows a number it applies to. */}
                        {numbers.note && group.apps.some((app) => app.kind === "feature" && numbers.stats[app.to]) && (
                          <span className="ms-2 font-sans text-[13px] font-normal text-ink-soft">{numbers.note}</span>
                        )}
                      </h2>
                      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(14.5rem,1fr))] sm:gap-4">
                        {group.apps.map((app) => (
                          <li key={app.id} className="min-w-0">
                            {app.kind === "feature" ? (
                              <AppCard app={app} state={stateOf(app)} running={numbers.running[app.to]} stat={numbers.stats[app.to]} />
                            ) : (
                              <AppCard app={app} state={stateOf(app)} />
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </DataState>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The mark, where it stands across from it, then the name and one line. */
function AppCard({ app, state, running, stat }: { app: StoreApp; state: AppState; /** How many of its offers are switched on. */ running?: string; /** What it brought lately: said in place of what it is. */ stat?: string }) {
  const { locale } = useLocale();
  const t = useT(APP_STRINGS);
  const own = useT(STRINGS);
  const { currentWorkspace } = useWorkspace();
  const counts = useKnownWorkCounts(currentWorkspace?.id);
  const { busy, install } = useInstall();
  const name = textIn(app.name, locale);
  const mayInstall = app.kind === "feature" && hasPermission(currentWorkspace?.permissions, "workspace.manage");
  // A feature that is installed is opened to be used: straight to its page. Its settings are the small button.
  const inUse = app.kind === "feature" && state === "installed";
  const hasSettings = inUse && mayInstall;
  return (
    <div
      data-slot="app-card"
      className={cn(
        "group/app relative flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-paper-raised p-4 shadow-[var(--shadow-card)] sm:p-5",
        "transition-[border-color] duration-150 has-[a:hover]:border-primary/50 has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:outline-offset-2 has-[h3_a:focus-visible]:outline-primary motion-reduce:transition-none"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <AppMark app={app} />
        <div className="flex min-h-8 flex-wrap items-center justify-end gap-1">
          {hasSettings && (
            <IconButton icon={IconSettings} to={`/apps/${app.id}`} label={fmt(own.options, { name })} className="relative z-10 text-ink-soft" />
          )}
          {state === "none" && app.kind === "feature" ? (
            mayInstall && (
              <Button size="sm" variant="outline" className="relative z-10" aria-label={`${t.install} ${name}`} disabled={busy !== null} onClick={() => void install(app)}>
                {busy ? t.installing : t.install}
              </Button>
            )
          ) : (
            // A phone's card has no room for both: the settings button is only on an app that is in.
            <span className={cn(hasSettings && !running && "max-sm:sr-only")}>
              <AppStateMark state={state} label={inUse ? running : undefined} />
            </span>
          )}
        </div>
      </div>
      <h3 className="mt-3.5 flex items-center gap-2 text-base leading-6 font-semibold text-ink">
        {/* The whole card opens the app; the buttons over it do their own work. */}
        <ViewLink to={inUse ? app.to : `/apps/${app.id}`} className="min-w-0 outline-none after:absolute after:inset-0 after:rounded-[inherit]">
          <bdi>{name}</bdi>
        </ViewLink>
        {app.id === "reviews" && inUse && <NavBadge kind="reviews" count={counts.reviews} />}
      </h3>
      <p className={cn("mt-1 line-clamp-2 text-[13px] leading-5", stat ? "font-medium text-ink tabular-nums" : "text-ink-soft")}>{stat ?? textIn(app.hint, locale)}</p>
    </div>
  );
}
