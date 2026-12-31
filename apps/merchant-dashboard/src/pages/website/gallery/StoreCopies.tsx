import { useId, useMemo, useState } from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { websiteCopyCreate, websiteCopyRename, type Website } from "@store-builder/api-client";
import { Button, cn, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@store-builder/ui";
import { IconCopy, IconDelete, IconEdit, IconLayers, IconMoreActions, IconPlus, type IconComponent } from "@/components/icons";
import { HelpMark } from "@/components/HelpMark";
import { StorePicture } from "@/components/StorePicture";
import { useToast } from "@/components/Toast";
import { ViewLink } from "@/components/ViewLink";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { formatDate, formatDateTime } from "@/lib/format";
import { useCachedAsync } from "@/lib/useCachedAsync";
import { storeLanguageOf } from "@/lib/storeLanguage";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { withLookDraft } from "../editor/shell/lookDraft";
import { accentOf, lookToPreview } from "../editor/storeLook";
import { ThemeSketch } from "../editor/ThemeSketch";
import { CopyNameDialog, DeleteCopyDialog, PublishCopyDialog } from "./CopyDialogs";
import { siteFactsOf } from "./siteFacts";
import { copiesInOrder, copyNameOf } from "./copyNames";

const STRINGS = {
  en: {
    title: "Saved copies",
    hint: "A copy keeps your store's pages and look. Edit it on its own, then put it live when you want: the store it replaces is kept here.",
    add: "Save a copy",
    empty: "No copies yet. Save one before a big change, or to prepare a look for a season, and go back to it any time.",
    defaultName: "Copy of {date}",
    edited: "Last saved {when}",
    wasLive: "Was live before",
    edit: "Edit",
    editNamed: "Edit {name}",
    publish: "Publish",
    publishNamed: "Publish {name}",
    more: "More for {name}",
    rename: "Rename",
    duplicate: "Save a copy of it",
    delete: "Delete",
    showAll: "Show all ({n})",
    saved: "“{name}” is saved.",
    published: "“{name}” is live. The store it replaced is with your copies.",
    deleted: "“{name}” deleted.",
  },
  ar: {
    title: "النسخ المحفوظة",
    hint: "تحفظ النسخة صفحات متجرك وشكله. عدّلها وحدها، ثم انشرها وقتما تريد: والمتجر الذي تحل مكانه يُحفظ هنا.",
    add: "حفظ نسخة",
    empty: "لا توجد نسخ بعد. احفظ نسخة قبل أي تغيير كبير، أو لتجهيز شكل لموسم، وارجع إليها في أي وقت.",
    defaultName: "نسخة {date}",
    edited: "آخر حفظ {when}",
    wasLive: "كانت منشورة من قبل",
    edit: "تعديل",
    editNamed: "تعديل {name}",
    publish: "نشر",
    publishNamed: "نشر {name}",
    more: "المزيد لـ{name}",
    rename: "تغيير الاسم",
    duplicate: "حفظ نسخة منها",
    delete: "حذف",
    showAll: "عرض الكل ({n})",
    saved: "حُفظت «{name}».",
    published: "«{name}» منشورة الآن. والمتجر الذي حلّت مكانه محفوظ مع نسخك.",
    deleted: "تم حذف «{name}».",
  },
} satisfies Messages;

// The row of the list kit's menus: 36px under a mouse, 44px under a thumb.
const MENU_ITEM = "min-h-9 cursor-pointer items-center gap-3 rounded-[0.625rem] px-2.5 py-2 pointer-coarse:min-h-11 pointer-coarse:py-3";
const ACTION = "min-h-9 rounded-full px-3.5 pointer-coarse:min-h-11";
/** Each shown copy asks for its pages to draw its picture: three beside the store, the rest when asked for. */
const SHOWN = 3;

type Asking = { kind: "rename" | "copy" | "publish" | "delete"; site: Website };

function CopyRow({ site, onAsk }: { site: Website; onAsk: (asking: Asking) => void }) {
  const t = useT(STRINGS);
  const { dir } = useLocale();
  const workspaceId = useWorkspaceId();
  const { currentWorkspace } = useWorkspace();
  const name = copyNameOf(site);
  const details = useCachedAsync(
    `website:copy:${workspaceId}:${site.id}`,
    async () => {
      const detail = await apiClient.getWebsite(workspaceId, site.id);
      const { home, editedAt } = siteFactsOf(detail);
      return { home, editedAt, lookDraft: detail.website.lookDraft ?? null };
    },
    [workspaceId, site.id]
  );
  // Drawn in the look it was kept with, not the one the store wears today.
  const look = useMemo(() => withLookDraft(currentWorkspace, details.data?.lookDraft), [currentWorkspace, details.data]);
  const theme = useMemo(() => lookToPreview(look), [look]);
  const sketch = <ThemeSketch theme={look.storeTheme} mode="light" accent={accentOf(look)} title={name} className="h-full" />;
  const editTo = `/website/${site.id}/edit`;

  const menu: Array<{ kind: Asking["kind"]; label: string; icon: IconComponent; destructive?: boolean }> = [
    { kind: "rename", label: t.rename, icon: IconEdit },
    { kind: "copy", label: t.duplicate, icon: IconCopy },
    { kind: "delete", label: t.delete, icon: IconDelete, destructive: true },
  ];

  return (
    <li className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0">
      <div className="relative aspect-[16/10] w-24 shrink-0 overflow-hidden rounded-xl bg-paper-sunken ring-1 ring-line" aria-hidden>
        <StorePicture
          workspaceId={workspaceId}
          picture={`copy:${site.id}`}
          home={details.data ? details.data.home : undefined}
          // As they are saved: the look read from them numbers its menu entries anew each time.
          madeFrom={[currentWorkspace?.name, currentWorkspace?.logoUrl, currentWorkspace?.themeSettings, details.data?.lookDraft]}
          theme={theme}
          locale={storeLanguageOf(currentWorkspace)}
          title={name}
          sketch={sketch}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink" title={name}>
          <bdi>{name}</bdi>
        </p>
        <p className="truncate text-xs leading-5 text-ink-soft">
          {site.publishedRevisionId ? t.wasLive : fmt(t.edited, { when: formatDateTime(details.data?.editedAt ?? site.updatedAt) })}
        </p>
        <div className="mt-1 flex items-center gap-1.5">
          <Button asChild size="sm" variant="outline" className={ACTION}>
            <ViewLink to={editTo} aria-label={fmt(t.editNamed, { name })}>
              {t.edit}
            </ViewLink>
          </Button>
          <Button size="sm" variant="outline" className={ACTION} aria-label={fmt(t.publishNamed, { name })} onClick={() => onAsk({ kind: "publish", site })}>
            {t.publish}
          </Button>
          <DirectionProvider direction={dir}>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label={fmt(t.more, { name })}
                    className="ms-auto inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-wash/6 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary aria-expanded:bg-wash/6 aria-expanded:text-ink pointer-coarse:size-11"
                  />
                }
              >
                <IconMoreActions className="size-5" aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="bottom" align="end" sideOffset={6} className="w-auto min-w-48 rounded-[1.125rem] p-1.5">
                {menu.map(({ kind, label, icon: RowIcon, destructive }) => (
                  <DropdownMenuItem key={kind} variant={destructive ? "destructive" : undefined} onClick={() => onAsk({ kind, site })} className={MENU_ITEM}>
                    <RowIcon className="size-[18px]" aria-hidden />
                    <span className="min-w-0 flex-1">{label}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </DirectionProvider>
        </div>
      </div>
    </li>
  );
}

/**
 * The store's kept copies, beside it: every site a store has but the one
 * shoppers see. Each opens in the editor on its own, and is published in the
 * live one's place, which then joins this list (backend siteCopies.js) — so
 * nothing here is ever lost by trying another look.
 */
export function StoreCopies({ current, copies, onChanged }: { current: Website; copies: ReadonlyArray<Website>; onChanged: () => Promise<void> }) {
  const t = useT(STRINGS);
  const toast = useToast();
  const titleId = useId();
  const workspaceId = useWorkspaceId();
  const { refresh: refreshStore } = useWorkspace();
  const [asking, setAsking] = useState<Asking | null>(null);
  const [all, setAll] = useState(false);
  const rows = useMemo(() => copiesInOrder(copies), [copies]);
  const shown = all ? rows : rows.slice(0, SHOWN);
  const only = (kind: Asking["kind"]) => (asking?.kind === kind ? asking.site : null);

  async function done(message: string, site: string) {
    await onChanged();
    setAsking(null);
    toast.success(fmt(message, { name: site }));
  }

  async function saveCopy(of: Website, name: string) {
    await websiteCopyCreate(apiClient, workspaceId, of.id, name);
    await done(t.saved, name);
  }

  async function rename(site: Website, name: string) {
    await websiteCopyRename(apiClient, workspaceId, site.id, name);
    await done(t.saved, name);
  }

  async function publish(site: Website) {
    await apiClient.publishWebsite(workspaceId, site.id);
    // Its colours, header and footer went live with it: the dashboard's own copy of the store's look is old now.
    await refreshStore({ silent: true });
    await done(t.published, copyNameOf(site));
  }

  async function remove(site: Website) {
    await apiClient.deleteWebsite(workspaceId, site.id);
    await done(t.deleted, copyNameOf(site));
  }

  const addButton = (
    <Button size="sm" variant="outline" className={cn(ACTION, "shrink-0")} onClick={() => setAsking({ kind: "copy", site: current })}>
      <IconPlus className="size-4" aria-hidden />
      {t.add}
    </Button>
  );

  return (
    <section data-slot="store-copies" aria-labelledby={titleId} className="flex min-w-0 flex-1 flex-col">
      <div className="flex min-h-11 items-center gap-1.5">
        <h3 id={titleId} className="text-base font-semibold text-ink">
          {t.title}
        </h3>
        <HelpMark>{t.hint}</HelpMark>
        <span className="flex-1" />
        {rows.length > 0 && addButton}
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl bg-paper-sunken px-5 py-6 text-center">
          <IconLayers className="size-6 text-primary" aria-hidden />
          <p className="max-w-xs text-sm leading-6 text-ink-soft">{t.empty}</p>
          {addButton}
        </div>
      ) : (
        <>
          <ul className={cn("min-w-0", all && "max-h-[22rem] overflow-y-auto overscroll-contain pe-1")}>
            {shown.map((site) => (
              <CopyRow key={site.id} site={site} onAsk={setAsking} />
            ))}
          </ul>
          {rows.length > shown.length && (
            <Button size="sm" variant="ghost" className="min-h-11 self-start rounded-full px-3" onClick={() => setAll(true)}>
              {fmt(t.showAll, { n: rows.length })}
            </Button>
          )}
        </>
      )}

      {asking?.kind === "copy" && (
        <CopyNameDialog
          mode="save"
          initial={fmt(t.defaultName, { date: formatDate(new Date().toISOString()) })}
          onClose={() => setAsking(null)}
          onSave={(name) => saveCopy(asking.site, name)}
        />
      )}
      {asking?.kind === "rename" && (
        <CopyNameDialog mode="rename" initial={copyNameOf(asking.site)} onClose={() => setAsking(null)} onSave={(name) => rename(asking.site, name)} />
      )}
      <PublishCopyDialog site={only("publish")} onClose={() => setAsking(null)} onPublish={publish} />
      <DeleteCopyDialog site={only("delete")} onClose={() => setAsking(null)} onDelete={remove} />
    </section>
  );
}
