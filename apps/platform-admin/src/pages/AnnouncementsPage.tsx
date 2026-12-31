import { useMemo, useState, type FormEvent } from "react";
import { Info, Pencil, Plus, Trash2, TriangleAlert, X } from "lucide-react";
import { Alert, Button, cn } from "@store-builder/ui";
import { PageHeader } from "@/components/PageHeader";
import { DataState, EmptyBlock } from "@/components/DataState";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FilterChips, SelectField, TextAreaField, TextField } from "@/components/forms";
import { Status, StatusBadge } from "@/components/StatusBadge";
import { Toggle } from "@/components/Toggle";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { P } from "@/lib/permissions";
import { useAsync } from "@/lib/useAsync";
import { getErrorMessage } from "@/lib/errors";
import * as adminApi from "@/lib/adminApi";
import type { AdminWorkspaceRow } from "@/lib/adminApi";
import type {
  AdminAnnouncement as Announcement,
  AdminPlan as Plan,
  AnnouncementAudience,
  AnnouncementSeverity,
} from "@store-builder/api-client";
import { formatDateTime, toDateTimeInput } from "@/lib/format";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    titlePlaceholder: "Announcement title",
    bodyPlaceholder: "Message shown to merchants at the top of their dashboard.",
    dismissPreview: "Dismiss (preview)",
    all: "All",
    live: "Live",
    scheduled: "Scheduled",
    ended: "Ended",
    planNamed: "Plan: {name}",
    unknownPlan: "Unknown plan",
    onePlan: "One plan",
    storeNamed: "Workspace: {name}",
    allMerchants: "All merchants",
    title: "Announcements",
    description: "Banner messages shown in merchant dashboards.",
    new: "New announcement",
    empty: "No announcements yet.",
    emptyState: "No announcements in this state.",
    info: "Info",
    warning: "Warning",
    period: "{from} to {to}",
    periodOpen: "From {from}, no end",
    editNamed: "Edit {title}",
    deleteNamed: "Delete {title}",
    createdBy: "Created by {name}",
    scheduledToast: "Announcement scheduled.",
    savedToast: "Announcement saved.",
    deleteTitle: "Delete “{title}”?",
    deleteHelp: "The banner is removed from merchant dashboards immediately.",
    delete: "Delete",
    deletedToast: "Announcement deleted.",
    needStart: "Start time is required.",
    editTitle: "Edit announcement",
    cancel: "Cancel",
    saving: "Saving…",
    schedule: "Schedule",
    publish: "Publish now",
    fTitle: "Title",
    message: "Message",
    severity: "Severity",
    audience: "Audience",
    onPlan: "Workspaces on a plan",
    single: "A single workspace",
    plan: "Plan",
    choosePlan: "Choose a plan…",
    workspace: "Workspace",
    chooseStore: "Choose a workspace…",
    starts: "Starts",
    ends: "Ends",
    optional: "Optional.",
    dismissible: "Dismissible",
    dismissibleHelp: "Merchants can close the banner.",
    preview: "Preview",
  },
  ar: {
    titlePlaceholder: "عنوان الإعلان",
    bodyPlaceholder: "رسالة تظهر للتجار أعلى لوحة التحكم.",
    dismissPreview: "إغلاق (معاينة)",
    all: "الكل",
    live: "ظاهر الآن",
    scheduled: "مجدول",
    ended: "منتهٍ",
    planNamed: "الخطة: {name}",
    unknownPlan: "خطة غير معروفة",
    onePlan: "خطة واحدة",
    storeNamed: "المتجر: {name}",
    allMerchants: "جميع التجار",
    title: "الإعلانات",
    description: "رسائل تظهر كشريط في لوحات تحكم التجار.",
    new: "إعلان جديد",
    empty: "لا توجد إعلانات بعد.",
    emptyState: "لا توجد إعلانات بهذه الحالة.",
    info: "معلومة",
    warning: "تنبيه",
    period: "من {from} إلى {to}",
    periodOpen: "من {from}، بلا نهاية",
    editNamed: "تعديل {title}",
    deleteNamed: "حذف {title}",
    createdBy: "أنشأه {name}",
    scheduledToast: "تمت جدولة الإعلان.",
    savedToast: "تم حفظ الإعلان.",
    deleteTitle: "حذف \"{title}\"؟",
    deleteHelp: "يُزال الشريط من لوحات تحكم التجار فورًا.",
    delete: "حذف",
    deletedToast: "تم حذف الإعلان.",
    needStart: "وقت البداية مطلوب.",
    editTitle: "تعديل الإعلان",
    cancel: "إلغاء",
    saving: "جارٍ الحفظ…",
    schedule: "جدولة",
    publish: "نشر الآن",
    fTitle: "العنوان",
    message: "الرسالة",
    severity: "الأهمية",
    audience: "الجمهور",
    onPlan: "المتاجر المشتركة في خطة",
    single: "متجر واحد",
    plan: "الخطة",
    choosePlan: "اختر خطة…",
    workspace: "المتجر",
    chooseStore: "اختر متجرًا…",
    starts: "يبدأ",
    ends: "ينتهي",
    optional: "اختياري.",
    dismissible: "قابل للإغلاق",
    dismissibleHelp: "يستطيع التجار إغلاق الشريط.",
    preview: "معاينة",
  },
} satisfies Messages;

type Filter = "all" | "live" | "scheduled" | "ended";

interface AnnouncementForm {
  id?: string;
  title: string;
  body: string;
  severity: AnnouncementSeverity;
  audience: AnnouncementAudience;
  planId: string;
  workspaceId: string;
  startsAt: string;
  endsAt: string;
  dismissible: boolean;
}

function emptyForm(): AnnouncementForm {
  const start = new Date(Date.now() + 3_600_000);
  start.setMinutes(0, 0, 0);
  return { title: "", body: "", severity: "info", audience: "all", planId: "", workspaceId: "", startsAt: toDateTimeInput(start.toISOString()), endsAt: "", dismissible: true };
}

export function AnnouncementBanner({ title, body, severity, dismissible }: { title: string; body: string; severity: AnnouncementSeverity; dismissible: boolean }) {
  const tx = useT(STRINGS);
  const Icon = severity === "warning" ? TriangleAlert : Info;
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[0.875rem] border px-4 py-3 text-sm",
        severity === "warning" ? "border-accent/30 bg-accent-soft" : "border-primary/20 bg-primary-soft"
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", severity === "warning" ? "text-accent-dark" : "text-primary-dark dark:text-primary")} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{title || tx.titlePlaceholder}</p>
        <p className="text-ink-soft">{body || tx.bodyPlaceholder}</p>
      </div>
      {dismissible && <X className="mt-0.5 size-4 shrink-0 text-ink-soft" aria-label={tx.dismissPreview} />}
    </div>
  );
}

export function AnnouncementsPage() {
  const tx = useT(STRINGS);
  const toast = useToast();
  const { can } = useAuth();
  const canManage = can(P.ANNOUNCEMENTS_MANAGE);
  // Naming a plan or a store takes the permission that reads them.
  const canReadPlans = can(P.PLANS_VIEW);
  const canReadStores = can(P.WORKSPACES_VIEW);
  const { data, loading, error, refresh, setData } = useAsync(
    () => {
      const plans = canReadPlans ? adminApi.listPlans() : Promise.resolve([] as Plan[]);
      // The store list reads the plans too (their currencies): it is given this request.
      return Promise.all([
        adminApi.listAnnouncements(),
        plans,
        canReadStores ? adminApi.listWorkspaceRows(can, plans) : Promise.resolve([] as AdminWorkspaceRow[]),
      ]);
    },
    []
  );
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<AnnouncementForm | null>(null);
  const [deleting, setDeleting] = useState<Announcement | null>(null);

  const announcements = useMemo(() => data?.[0] ?? [], [data]);
  const plans = data?.[1] ?? [];
  const workspaces = data?.[2] ?? [];

  const setAnnouncements = (fn: (list: Announcement[]) => Announcement[]) =>
    setData((prev) => {
      if (!prev) throw new Error("Announcements not loaded.");
      return [fn(prev[0]), prev[1], prev[2]];
    });

  const filtered = announcements.filter((a) => filter === "all" || adminApi.announcementStatus(a) === filter);
  const options = (
    [
      ["all", tx.all],
      ["live", tx.live],
      ["scheduled", tx.scheduled],
      ["ended", tx.ended],
    ] as Array<[Filter, string]>
  ).map(([value, label]) => ({
    value,
    label,
    count: value === "all" ? announcements.length : announcements.filter((a) => adminApi.announcementStatus(a) === value).length,
  }));

  function audienceLabel(a: Announcement) {
    if (a.audience === "plan") return canReadPlans ? fmt(tx.planNamed, { name: plans.find((p) => p.id === a.planId)?.name ?? tx.unknownPlan }) : tx.onePlan;
    if (a.audience === "workspace") return fmt(tx.storeNamed, { name: a.workspaceName ?? a.workspaceId ?? "" });
    return tx.allMerchants;
  }

  return (
    <div>
      <PageHeader
        title={tx.title}
        description={tx.description}
        actions={
          canManage && (
            <Button onClick={() => setEditing(emptyForm())} disabled={!data}>
              <Plus /> {tx.new}
            </Button>
          )
        }
      />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        <FilterChips options={options} value={filter} onChange={setFilter} className="mb-4" />
        {filtered.length === 0 ? (
          <EmptyBlock message={announcements.length === 0 ? tx.empty : tx.emptyState} />
        ) : (
          <ul className="space-y-3">
            {filtered.map((a) => (
              <li key={a.id} className="rounded-[var(--radius-card)] bg-paper-raised shadow-[var(--shadow-card)] ring-1 ring-line p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Status value={adminApi.announcementStatus(a)} />
                  <StatusBadge tone={a.severity === "warning" ? "warning" : "info"}>{a.severity === "warning" ? tx.warning : tx.info}</StatusBadge>
                  <StatusBadge tone="neutral">{audienceLabel(a)}</StatusBadge>
                  <span className="text-xs text-ink-soft">
                    {a.endsAt ? fmt(tx.period, { from: formatDateTime(a.startsAt), to: formatDateTime(a.endsAt) }) : fmt(tx.periodOpen, { from: formatDateTime(a.startsAt) })}
                  </span>
                  {canManage && (
                    <div className="ms-auto flex gap-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={fmt(tx.editNamed, { title: a.title })}
                        onClick={() =>
                          setEditing({
                            id: a.id,
                            title: a.title,
                            body: a.body,
                            severity: a.severity,
                            audience: a.audience,
                            planId: a.planId ?? "",
                            workspaceId: a.workspaceId ?? "",
                            startsAt: toDateTimeInput(a.startsAt),
                            endsAt: toDateTimeInput(a.endsAt),
                            dismissible: a.dismissible,
                          })
                        }
                      >
                        <Pencil />
                      </Button>
                      <Button size="icon-sm" variant="ghost" aria-label={fmt(tx.deleteNamed, { title: a.title })} onClick={() => setDeleting(a)}>
                        <Trash2 className="text-danger" />
                      </Button>
                    </div>
                  )}
                </div>
                <AnnouncementBanner title={a.title} body={a.body} severity={a.severity} dismissible={a.dismissible} />
                <p className="mt-2 text-xs text-ink-soft">{fmt(tx.createdBy, { name: a.createdBy ?? "" })}</p>
              </li>
            ))}
          </ul>
        )}
      </DataState>

      {editing && data && (
        <AnnouncementEditor
          initial={editing}
          plans={plans}
          workspaces={workspaces}
          canReadPlans={canReadPlans}
          canReadStores={canReadStores}
          onClose={() => setEditing(null)}
          onSaved={(a) => {
            setAnnouncements((list) => (list.some((x) => x.id === a.id) ? list.map((x) => (x.id === a.id ? a : x)) : [a, ...list]));
            toast.success(adminApi.announcementStatus(a) === "scheduled" ? tx.scheduledToast : tx.savedToast);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title={fmt(tx.deleteTitle, { title: deleting?.title ?? "" })}
        description={tx.deleteHelp}
        confirmLabel={tx.delete}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await adminApi.deleteAnnouncement(deleting.id);
          setAnnouncements((list) => list.filter((x) => x.id !== deleting.id));
          toast.success(tx.deletedToast);
          setDeleting(null);
        }}
      />
    </div>
  );
}

function AnnouncementEditor({
  initial,
  plans,
  workspaces,
  canReadPlans,
  canReadStores,
  onClose,
  onSaved,
}: {
  initial: AnnouncementForm;
  plans: Plan[];
  workspaces: AdminWorkspaceRow[];
  canReadPlans: boolean;
  canReadStores: boolean;
  onClose: () => void;
  onSaved: (a: Announcement) => void;
}) {
  const tx = useT(STRINGS);
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof AnnouncementForm>(k: K, v: AnnouncementForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.startsAt) {
      setError(tx.needStart);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onSaved(
        await adminApi.saveAnnouncement({
          id: form.id,
          title: form.title,
          body: form.body,
          severity: form.severity,
          audience: form.audience,
          planId: form.planId || null,
          workspaceId: form.workspaceId || null,
          startsAt: new Date(form.startsAt).toISOString(),
          endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
          dismissible: form.dismissible,
        })
      );
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={form.id ? tx.editTitle : tx.new}
      className="max-w-2xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="announcement-form" disabled={busy}>
            {busy ? tx.saving : form.startsAt && new Date(form.startsAt).getTime() > Date.now() ? tx.schedule : tx.publish}
          </Button>
        </>
      }
    >
      <form id="announcement-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <TextField label={tx.fTitle} required maxLength={80} value={form.title} onChange={(e) => set("title", e.target.value)} />
        <TextAreaField label={tx.message} required maxLength={280} hint={`${form.body.length}/280`} value={form.body} onChange={(e) => set("body", e.target.value)} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label={tx.severity} value={form.severity} onChange={(e) => set("severity", e.target.value as AnnouncementSeverity)}>
            <option value="info">{tx.info}</option>
            <option value="warning">{tx.warning}</option>
          </SelectField>
          <SelectField label={tx.audience} value={form.audience} onChange={(e) => set("audience", e.target.value as AnnouncementAudience)}>
            <option value="all">{tx.allMerchants}</option>
            {(canReadPlans || form.audience === "plan") && <option value="plan">{tx.onPlan}</option>}
            {(canReadStores || form.audience === "workspace") && <option value="workspace">{tx.single}</option>}
          </SelectField>
          {form.audience === "plan" && canReadPlans && (
            <SelectField label={tx.plan} required value={form.planId} onChange={(e) => set("planId", e.target.value)}>
              <option value="">{tx.choosePlan}</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectField>
          )}
          {form.audience === "workspace" && canReadStores && (
            <SelectField label={tx.workspace} required value={form.workspaceId} onChange={(e) => set("workspaceId", e.target.value)}>
              <option value="">{tx.chooseStore}</option>
              {workspaces.map(({ workspace }) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name}
                </option>
              ))}
            </SelectField>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label={tx.starts} type="datetime-local" required value={form.startsAt} onChange={(e) => set("startsAt", e.target.value)} />
          <TextField label={tx.ends} type="datetime-local" hint={tx.optional} value={form.endsAt} onChange={(e) => set("endsAt", e.target.value)} />
        </div>
        <Toggle label={tx.dismissible} description={tx.dismissibleHelp} checked={form.dismissible} onChange={(v) => set("dismissible", v)} />
        <div>
          <p className="mb-2 text-sm font-medium text-ink">{tx.preview}</p>
          <div className="rounded-[0.875rem] border border-dashed border-line bg-paper-sunken p-3">
            <AnnouncementBanner title={form.title} body={form.body} severity={form.severity} dismissible={form.dismissible} />
          </div>
        </div>
      </form>
    </Modal>
  );
}
