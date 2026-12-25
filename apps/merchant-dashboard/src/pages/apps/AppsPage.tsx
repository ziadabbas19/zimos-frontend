import { useMemo, useState } from "react";
import { Button, cn } from "@store-builder/ui";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { ChipRow, ListToolbar } from "@/components/list";
import { PageHeader } from "@/components/PageHeader";
import { Segmented } from "@/components/Segmented";
import { StatusBadge } from "@/components/StatusBadge";
import { ViewLink } from "@/components/ViewLink";
import { IconCheck, IconSearch } from "@/components/icons";
import { useWorkspace } from "@/context/WorkspaceContext";
import { textIn, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { hasPermission } from "@/lib/permissions";
import { matchesFolded } from "@/pages/offers/hub/foldText";
import { APP_CATEGORIES, type AppCategory, type StoreApp } from "./appCatalog";
import { AppMark } from "./AppMark";
import { APP_STRINGS } from "./appStrings";
import { useAppLibrary, type AppState } from "./useAppLibrary";
import { useInstall } from "./useInstall";

const STRINGS = {
  en: {
    search: "Search the apps",
    placeholder: "Search: Bosta, pixel, Google Sheets…",
    sections: "Sections",
    all: "All",
    show: "Show",
    mine: "Installed",
    available: "Not installed",
    noneTitle: "No app by that name",
    noneBody: "Try another word. Anything that can receive a web address connects through “Any other app”.",
    emptyTitle: "Nothing here yet",
    emptyBody: "Show all the apps and install what you need.",
    reset: "Show all apps",
  },
  ar: {
    search: "ابحث في التطبيقات",
    placeholder: "ابحث: بوسطة، بيكسل، شيت…",
    sections: "الأقسام",
    all: "الكل",
    show: "عرض",
    mine: "المثبّتة",
    available: "غير المثبّتة",
    noneTitle: "لا يوجد تطبيق بهذا الاسم",
    noneBody: "جرّب كلمة أخرى. أي نظام يستقبل البيانات على رابط يمكن ربطه من «أي تطبيق آخر».",
    emptyTitle: "لا يوجد شيء هنا بعد",
    emptyBody: "اعرض كل التطبيقات وثبّت ما تحتاجه.",
    reset: "عرض كل التطبيقات",
  },
} satisfies Messages;

type Shown = "all" | "mine" | "available";
/** An app with nothing to connect counts with the installed ones. */
const isMine = (state: AppState) => state !== "none";

/**
 * Apps: everything the store can connect or add, by section, under one search.
 * A card opens the app's own page, where it is connected, opened or removed; a
 * feature that was removed goes back in from its card.
 */
export function AppsPage() {
  const t = useT(STRINGS);
  const said = useT(APP_STRINGS);
  const { locale } = useLocale();
  const { apps, stateOf, connections } = useAppLibrary();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<AppCategory | "all">("all");
  const [shown, setShown] = useState<Shown>("all");

  // Only the sections with something in them for this member.
  const sections = APP_CATEGORIES.filter((section) => apps.some((app) => app.category === section.id));
  const matching = useMemo(
    () => apps.filter((app) => matchesFolded([app.name.en, app.name.ar, app.hint.en, app.hint.ar, ...(app.words ?? [])].join(" "), q)),
    [apps, q]
  ).filter((app) => shown === "all" || isMine(stateOf(app)) === (shown === "mine"));
  // A search looks everywhere: the section chosen before it would only hide what it finds.
  const picked = q.trim() === "" ? category : "all";
  const groups = sections
    .filter((section) => picked === "all" || section.id === picked)
    .map((section) => ({ ...section, apps: matching.filter((app) => app.category === section.id) }))
    .filter((section) => section.apps.length > 0);

  function reset() {
    setQ("");
    setCategory("all");
    setShown("all");
  }

  return (
    <div>
      <PageHeader title={said.title} description={said.description} />
      <div className="space-y-3">
        <ListToolbar search={{ value: q, onChange: setQ, placeholder: t.placeholder, label: t.search }}>
          <Segmented
            label={t.show}
            value={shown}
            onChange={setShown}
            options={[
              { value: "all", label: t.all },
              { value: "mine", label: t.mine },
              { value: "available", label: t.available },
            ]}
          />
        </ListToolbar>
        <ChipRow
          label={t.sections}
          value={picked}
          onChange={setCategory}
          items={[{ value: "all" as const, label: t.all }, ...sections.map((section) => ({ value: section.id, label: textIn(section.title, locale) }))]}
        />
      </div>

      <div className="mt-6">
        <DataState loading={connections.loading} error={connections.error} onRetry={() => void connections.refresh()}>
          {groups.length === 0 ? (
            <EmptyState
              icon={<IconSearch aria-hidden />}
              title={q.trim() ? t.noneTitle : t.emptyTitle}
              description={q.trim() ? t.noneBody : t.emptyBody}
              action={
                <Button variant="outline" onClick={reset}>
                  {t.reset}
                </Button>
              }
            />
          ) : (
            <div className="space-y-8">
              {groups.map((group) => (
                <section key={group.id} aria-labelledby={`apps-${group.id}`} className="min-w-0">
                  <h2 id={`apps-${group.id}`} className="mb-3 flex items-baseline gap-2 text-base font-semibold text-ink">
                    {textIn(group.title, locale)}
                    <span aria-hidden className="tabular text-sm font-normal text-ink-soft">
                      {group.apps.length}
                    </span>
                  </h2>
                  <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {group.apps.map((app) => (
                      <li key={app.id} className="min-w-0">
                        <AppCard app={app} state={stateOf(app)} />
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
  );
}

function AppCard({ app, state }: { app: StoreApp; state: AppState }) {
  const { locale } = useLocale();
  const t = useT(APP_STRINGS);
  const { currentWorkspace } = useWorkspace();
  const { busy, install } = useInstall();
  const name = textIn(app.name, locale);
  const mayInstall = app.kind === "feature" && hasPermission(currentWorkspace?.permissions, "workspace.manage");
  return (
    <div
      data-slot="app-card"
      className={cn(
        "relative flex h-full items-start gap-3.5 rounded-[var(--radius-card)] border border-line bg-paper-raised p-4 shadow-[var(--shadow-card)]",
        "transition-[border-color,translate] duration-150 has-[a:hover]:border-primary/40 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary motion-reduce:transition-none"
      )}
    >
      <AppMark app={app} />
      <div className="flex min-h-full min-w-0 flex-1 flex-col">
        <h3 className="text-[15px] leading-6 font-semibold text-ink">
          {/* The whole card opens the app; the button over it does its own work. */}
          <ViewLink to={`/apps/${app.id}`} className="outline-none after:absolute after:inset-0 after:rounded-[inherit]">
            <bdi>{name}</bdi>
          </ViewLink>
        </h3>
        <p className="mt-0.5 line-clamp-2 text-[13px] leading-5 text-ink-soft">{textIn(app.hint, locale)}</p>
        <div className="mt-auto flex min-h-10 items-end pt-2.5">
          {state === "none" && app.kind === "feature" ? (
            mayInstall && (
              <Button size="sm" variant="outline" className="relative z-10" aria-label={`${t.install} ${name}`} disabled={busy !== null} onClick={() => void install(app)}>
                {busy ? t.installing : t.install}
              </Button>
            )
          ) : (
            <AppStateText state={state} />
          )}
        </div>
      </div>
    </div>
  );
}

/** Where an app stands. Only what needs a hand is filled: the rest is quiet ink. */
export function AppStateText({ state }: { state: AppState }) {
  const t = useT(APP_STRINGS);
  if (state === "attention") return <StatusBadge value="attention" tone="danger" text={t.attention} />;
  if (state === "none") return <span className="text-[13px] font-semibold text-primary">{t.connect}</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft">
      {state !== "paused" && <IconCheck className="size-3.5" strokeWidth={2.5} aria-hidden />}
      {t[state]}
    </span>
  );
}
