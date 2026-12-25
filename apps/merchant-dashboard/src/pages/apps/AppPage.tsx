import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import { Button, Card } from "@store-builder/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { IconArrowLeft, IconSearch } from "@/components/icons";
import { ViewLink } from "@/components/ViewLink";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, textIn, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { hasPermission } from "@/lib/permissions";
import type { FeatureApp } from "./appCatalog";
import { AppMark } from "./AppMark";
import { AppSetup } from "./AppSetup";
import { AppStateText } from "./AppsPage";
import { APP_STRINGS } from "./appStrings";
import { useAppLibrary, type AppState } from "./useAppLibrary";
import { useInstall } from "./useInstall";

const STRINGS = {
  en: {
    unknownTitle: "This app is not here",
    unknownBody: "It may be switched off for your store, or not yours to change.",
    toAll: "All apps",
    open: "Open {name}",
    remove: "Remove",
    removing: "Removing…",
    cancel: "Cancel",
    removeTitle: "Remove {name}?",
    stops: "It is switched off for your shoppers and leaves your menu. Nothing is deleted: install it again and everything is where you left it.",
    keepsRunning: "It leaves your menu and nothing is deleted. What you already put on your store stays there: to stop it, open it and switch it off first.",
    menuOnly: "It leaves your menu and nothing is deleted. Your store does not change.",
    inMenu: "It is in your menu, ready to use.",
    notInstalled: "It is not in your menu. Everything you did in it before is kept.",
    ownerOnly: "Only the store owner or a workspace manager can install and remove apps.",
  },
  ar: {
    unknownTitle: "هذا التطبيق غير موجود هنا",
    unknownBody: "قد يكون غير متاح لمتجرك، أو خارج صلاحياتك.",
    toAll: "كل التطبيقات",
    open: "فتح {name}",
    remove: "إزالة",
    removing: "جارٍ الإزالة…",
    cancel: "إلغاء",
    removeTitle: "إزالة «{name}»؟",
    stops: "يتوقف عند عملائك ويختفي من قائمتك. لا يُحذف شيء: ثبّته من جديد وستجد كل شيء كما تركته.",
    keepsRunning: "يختفي من قائمتك ولا يُحذف شيء. ما وضعته في متجرك منه يبقى ظاهرًا: لإيقافه، افتحه وأوقفه أولًا.",
    menuOnly: "يختفي من قائمتك ولا يُحذف شيء. لا يتغير متجرك.",
    inMenu: "موجود في قائمتك وجاهز للاستخدام.",
    notInstalled: "ليس في قائمتك. كل ما عملته فيه من قبل محفوظ.",
    ownerOnly: "تثبيت التطبيقات وإزالتها لصاحب المتجر أو مديره فقط.",
  },
} satisfies Messages;

/** One app of the library: what it is, where it stands, and its connection or its way in. */
export function AppPage() {
  const t = useT(STRINGS);
  const said = useT(APP_STRINGS);
  const { locale } = useLocale();
  const { appId } = useParams();
  const { apps, stateOf, connections } = useAppLibrary();
  const app = apps.find((item) => item.id === appId);
  const state = app ? stateOf(app) : "none";
  // Stable: a section inside calls it from an effect (TrackingPixelsSection onCount).
  const { refresh } = connections;
  const changed = useCallback(() => void refresh({ silent: true }), [refresh]);

  return (
    <div className="max-w-3xl">
      <ViewLink to="/apps" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft transition-colors hover:text-primary pointer-coarse:min-h-11">
        <IconArrowLeft className="size-4 rtl:-scale-x-100" aria-hidden />
        {said.title}
      </ViewLink>
      {/* What the server offers (couriers, gateways) is only known once it answers. */}
      <DataState loading={connections.loading && !app} error={app ? null : connections.error} onRetry={() => void connections.refresh()}>
        {!app ? (
          <EmptyState
            icon={<IconSearch aria-hidden />}
            title={t.unknownTitle}
            description={t.unknownBody}
            action={
              <Button asChild variant="outline">
                <ViewLink to="/apps">{t.toAll}</ViewLink>
              </Button>
            }
          />
        ) : (
          <>
            <header className="mb-6 flex items-start gap-4">
              <AppMark app={app} className="size-14 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h1 className="font-display text-2xl font-semibold text-ink">
                    <bdi>{textIn(app.name, locale)}</bdi>
                  </h1>
                  {state !== "none" && state !== "ready" && <AppStateText state={state} />}
                </div>
                <p className="mt-1 text-sm leading-6 text-ink-soft">{textIn(app.hint, locale)}</p>
              </div>
            </header>
            {app.kind === "feature" ? <Feature app={app} state={state} /> : <AppSetup key={app.id} app={app} state={state} onChanged={changed} />}
          </>
        )}
      </DataState>
    </div>
  );
}

function Feature({ app, state }: { app: FeatureApp; state: AppState }) {
  const t = useT(STRINGS);
  const said = useT(APP_STRINGS);
  const { locale } = useLocale();
  const { currentWorkspace } = useWorkspace();
  const { busy, install, remove } = useInstall();
  const [asking, setAsking] = useState(false);
  const mayManage = hasPermission(currentWorkspace?.permissions, "workspace.manage");
  const name = textIn(app.name, locale);
  const installed = state === "installed";

  return (
    <Card className="gap-0 p-4 sm:p-5">
      <p className="text-sm leading-6 text-ink">{installed ? t.inMenu : t.notInstalled}</p>
      {!mayManage && <p className="mt-1 text-[13px] text-ink-soft">{t.ownerOnly}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {installed ? (
          <>
            <Button asChild>
              <ViewLink to={app.to}>{fmt(t.open, { name })}</ViewLink>
            </Button>
            {mayManage && (
              <Button variant="outline" onClick={() => setAsking(true)}>
                {t.remove}
              </Button>
            )}
          </>
        ) : (
          mayManage && (
            <Button disabled={busy !== null} onClick={() => void install(app)}>
              {busy ? said.installing : said.install}
            </Button>
          )
        )}
      </div>
      <ConfirmDialog
        open={asking}
        title={fmt(t.removeTitle, { name })}
        description={t[app.onRemove]}
        confirmLabel={t.remove}
        cancelLabel={t.cancel}
        busyLabel={t.removing}
        onCancel={() => setAsking(false)}
        onConfirm={async () => {
          await remove(app);
          setAsking(false);
        }}
      />
    </Card>
  );
}
