import { useCallback, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, cn } from "@store-builder/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { IconButton } from "@/components/IconButton";
import { IconClose, IconPin, IconSearch, IconUnpin } from "@/components/icons";
import { Modal } from "@/components/Modal";
import { usePinnedPage } from "@/components/SidebarShortcuts";
import { ViewLink } from "@/components/ViewLink";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, textIn, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { hasPermission } from "@/lib/permissions";
import type { FeatureApp } from "./appCatalog";
import { AppMark } from "./AppMark";
import { AppSetup } from "./AppSetup";
import { AppStateText } from "./AppState";
import { APP_STRINGS } from "./appStrings";
import type { AppState, useAppLibrary } from "./useAppLibrary";
import { useInstall } from "./useInstall";

const STRINGS = {
  en: {
    unknownTitle: "This app is not here",
    unknownBody: "It may be switched off for your store, or not yours to change.",
    toAll: "All apps",
    close: "Close",
    open: "Open {name}",
    remove: "Remove",
    removing: "Removing…",
    cancel: "Cancel",
    removeTitle: "Remove {name}?",
    stops: "It is switched off for your shoppers. Nothing is deleted: install it again and everything is where you left it.",
    keepsRunning: "Nothing is deleted. What you already put on your store stays there: to stop it, open it and switch it off first.",
    menuOnly: "Nothing is deleted and your store does not change. Install it again whenever you need it.",
    isInstalled: "Installed and ready to use.",
    notInstalled: "Not installed. Everything you did in it before is kept.",
    pin: "Show in the side menu",
    unpin: "Take out of the side menu",
    ownerOnly: "Only the store owner or a workspace manager can install and remove apps.",
  },
  ar: {
    unknownTitle: "هذا التطبيق غير موجود هنا",
    unknownBody: "قد يكون غير متاح لمتجرك، أو خارج صلاحياتك.",
    toAll: "كل التطبيقات",
    close: "إغلاق",
    open: "فتح {name}",
    remove: "إزالة",
    removing: "جارٍ الإزالة…",
    cancel: "إلغاء",
    removeTitle: "إزالة «{name}»؟",
    stops: "يتوقف عند عملائك. لا يُحذف شيء: ثبّته من جديد وستجد كل شيء كما تركته.",
    keepsRunning: "لا يُحذف شيء. ما وضعته في متجرك منه يبقى ظاهرًا: لإيقافه، افتحه وأوقفه أولًا.",
    menuOnly: "لا يُحذف شيء ولا يتغير متجرك. ثبّته من جديد متى احتجت إليه.",
    isInstalled: "مثبّت وجاهز للاستخدام.",
    notInstalled: "غير مثبّت. كل ما عملته فيه من قبل محفوظ.",
    pin: "إظهار في القائمة الجانبية",
    unpin: "إخفاء من القائمة الجانبية",
    ownerOnly: "تثبيت التطبيقات وإزالتها لصاحب المتجر أو مديره فقط.",
  },
} satisfies Messages;

/** Says the library is the page before this one, so closing goes back to it instead of adding a step. */
export const OVER_LIBRARY = { overLibrary: true };

/** The dialog is the box: the cards the forms bring stand in it bare, with a hairline between two. */
const BARE = [
  "[&_:is([data-slot=card],section.border)]:overflow-visible [&_:is([data-slot=card],section.border)]:rounded-none",
  "[&_:is([data-slot=card],section.border)]:border-0 [&_:is([data-slot=card],section.border)]:bg-transparent",
  "[&_:is([data-slot=card],section.border)]:p-0 [&_:is([data-slot=card],section.border)]:shadow-none! [&_:is([data-slot=card],section.border)]:ring-0",
  "[&_:is([data-slot=card],section.border)+:is([data-slot=card],section.border)]:border-t",
  "[&_:is([data-slot=card],section.border)+:is([data-slot=card],section.border)]:pt-5",
].join(" ");

/** The dialog opens on the app's name: what it is is read first, not its closing button. */
const focusOnOpen = (node: HTMLElement | null) => node?.focus();

/**
 * One app of the library, over it: what it is, where it stands, and its
 * connection or its way in. Opened by its address, so a link, the search and
 * the assistant's answers land on it, and Back closes it.
 */
export function AppDialog({ appId, library }: { appId: string; /** The one the list under it reads: a change made here shows on the card at once. */ library: ReturnType<typeof useAppLibrary> }) {
  const t = useT(STRINGS);
  const said = useT(APP_STRINGS);
  const { locale } = useLocale();
  const navigate = useNavigate();
  const location = useLocation();
  const { apps, stateOf, connections } = library;
  const app = apps.find((item) => item.id === appId);
  const state = app ? stateOf(app) : "none";
  // Keys and addresses are typed here: once something is, only the cross and Escape close it.
  const [typed, setTyped] = useState(false);
  // Stable: a section inside may call it from an effect.
  const { refresh } = connections;
  const changed = useCallback(() => void refresh({ silent: true }), [refresh]);

  function close() {
    if ((location.state as typeof OVER_LIBRARY | null)?.overLibrary) navigate(-1);
    else navigate({ pathname: "/apps", search: location.search }, { replace: true });
  }

  const name = app ? textIn(app.name, locale) : said.title;
  return (
    <Modal
      open
      onClose={close}
      title={name}
      holdOpen={typed}
      className={cn("my-auto", app?.kind === "connection" ? "max-w-3xl" : "max-w-xl")}
      header={
        <header className="flex items-start gap-4 border-b border-line p-4 sm:p-5">
          {app && <AppMark app={app} />}
          <div className="min-w-0 flex-1 self-center">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 ref={focusOnOpen} tabIndex={-1} className="font-display text-xl leading-7 font-semibold text-ink outline-none">
                <bdi>{name}</bdi>
              </h2>
              {state !== "none" && state !== "ready" && <AppStateText state={state} />}
            </div>
            {app && <p className="mt-0.5 text-sm leading-6 text-ink-soft">{textIn(app.hint, locale)}</p>}
          </div>
          <IconButton icon={IconClose} label={t.close} onClick={close} className="-me-1.5 -mt-1 text-ink-soft" />
        </header>
      }
    >
      <div
        onInput={() => setTyped(true)}
        className={cn("sm:p-1", BARE)}
      >
        {/* What the server offers (couriers, gateways) is only known once it answers. */}
        <DataState loading={connections.loading && !app} error={app ? null : connections.error} onRetry={() => void connections.refresh()}>
          {!app ? (
            <EmptyState
              icon={<IconSearch aria-hidden />}
              title={t.unknownTitle}
              description={t.unknownBody}
              action={
                <Button variant="outline" onClick={close}>
                  {t.toAll}
                </Button>
              }
            />
          ) : app.kind === "feature" ? (
            <Feature app={app} state={state} />
          ) : (
            <AppSetup app={app} state={state} onChanged={changed} />
          )}
        </DataState>
      </div>
    </Modal>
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
  const pin = usePinnedPage(app.to);

  return (
    <div>
      <p className="text-sm leading-6 text-ink">{installed ? t.isInstalled : t.notInstalled}</p>
      {!mayManage && <p className="mt-1 text-[13px] text-ink-soft">{t.ownerOnly}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {installed ? (
          <>
            <Button asChild>
              <ViewLink to={app.to}>{fmt(t.open, { name })}</ViewLink>
            </Button>
            {/* For one used every day: a way to it from the menu, for this member alone. */}
            {pin && (
              <Button variant="outline" aria-pressed={pin.pinned} disabled={pin.full} onClick={pin.toggle}>
                {pin.pinned ? <IconUnpin aria-hidden /> : <IconPin aria-hidden />}
                {pin.pinned ? t.unpin : t.pin}
              </Button>
            )}
            {mayManage && (
              <Button variant="ghost" className="ms-auto text-ink-soft" onClick={() => setAsking(true)}>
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
    </div>
  );
}
