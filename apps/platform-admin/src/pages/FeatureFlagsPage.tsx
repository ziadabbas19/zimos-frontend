import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, Target, Trash2 } from "lucide-react";
import { Alert, Button, Input } from "@store-builder/ui";
import { PageHeader } from "@/components/PageHeader";
import { DataState, EmptyBlock } from "@/components/DataState";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { SearchInput, TextField } from "@/components/forms";
import { Mono, Panel } from "@/components/Panel";
import { StatusBadge } from "@/components/StatusBadge";
import { Toggle } from "@/components/Toggle";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { P } from "@/lib/permissions";
import { useAsync } from "@/lib/useAsync";
import { getErrorMessage } from "@/lib/errors";
import * as adminApi from "@/lib/adminApi";
import type { AdminWorkspaceRow } from "@/lib/adminApi";
import type {
  AdminFeatureFlag as FeatureFlag,
  AdminFeatureFlagInput as FeatureFlagInput,
} from "@store-builder/api-client";
import { formatRelative } from "@/lib/format";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    title: "Feature flags",
    description: "Gradual rollouts and per-workspace targeting.",
    newFlag: "New flag",
    search: "Search flags",
    enabledOf: "{on} of {all} enabled",
    empty: "No feature flags yet.",
    noMatch: "No flags match your search.",
    created: "Flag {key} created.",
    targetsSaved: "Targets updated for {key}.",
    deleteTitle: "Delete {key}?",
    deleteHelp: "Code checking this flag will receive the default (off).",
    deleteFlag: "Delete flag",
    deleted: "Flag deleted.",
    rolloutSet: "{key} rollout set to {n}%.",
    on: "On",
    off: "Off",
    targeted: "Targeted workspaces: {n}",
    noDescription: "No description.",
    updated: "Updated {when}",
    rollout: "Rollout",
    always: "Targeted workspaces always receive the flag.",
    enableFirst: "Enable the flag to roll out.",
    toggleLabel: "{key} enabled",
    turnedOn: "{key} turned on.",
    turnedOff: "{key} turned off.",
    targets: "Targets",
    deleteNamed: "Delete {key}",
    newTitle: "New feature flag",
    cancel: "Cancel",
    creating: "Creating…",
    create: "Create flag",
    key: "Key",
    keyHint: "Lowercase, dots and underscores. Can't be changed later in code without a migration.",
    fDescription: "Description",
    initial: "Initial rollout %",
    enabled: "Enabled",
    targetsTitle: "Targeted workspaces",
    targetsHelp: "Workspaces that always receive {key} when it is on, regardless of rollout %.",
    selected: "{n} selected",
    saving: "Saving…",
    saveTargets: "Save targets",
    filter: "Filter workspaces",
    unknown: "Targeted ids not in the current workspace list, which will be kept: {n}",
    noStores: "No workspaces match.",
  },
  ar: {
    title: "مفاتيح الميزات",
    description: "إطلاق تدريجي واستهداف متاجر بعينها.",
    newFlag: "مفتاح جديد",
    search: "ابحث في المفاتيح",
    enabledOf: "{on} من {all} مفعّلة",
    empty: "لا توجد مفاتيح ميزات بعد.",
    noMatch: "لا توجد مفاتيح تطابق بحثك.",
    created: "أُنشئ المفتاح {key}.",
    targetsSaved: "تم تحديث المتاجر المستهدفة لـ {key}.",
    deleteTitle: "حذف {key}؟",
    deleteHelp: "الكود الذي يقرأ هذا المفتاح سيحصل على القيمة الافتراضية (مغلق).",
    deleteFlag: "حذف المفتاح",
    deleted: "تم حذف المفتاح.",
    rolloutSet: "ضُبط إطلاق {key} على {n}%.",
    on: "مفعّل",
    off: "مغلق",
    targeted: "متاجر مستهدفة: {n}",
    noDescription: "بلا وصف.",
    updated: "آخر تحديث {when}",
    rollout: "الإطلاق",
    always: "المتاجر المستهدفة تحصل على الميزة دائمًا.",
    enableFirst: "فعّل المفتاح لبدء الإطلاق.",
    toggleLabel: "{key} مفعّل",
    turnedOn: "تم تفعيل {key}.",
    turnedOff: "تم إغلاق {key}.",
    targets: "المستهدفون",
    deleteNamed: "حذف {key}",
    newTitle: "مفتاح ميزة جديد",
    cancel: "إلغاء",
    creating: "جارٍ الإنشاء…",
    create: "إنشاء المفتاح",
    key: "المفتاح",
    keyHint: "أحرف صغيرة ونقاط وشرطات سفلية. لا يمكن تغييره لاحقًا في الكود بلا ترحيل.",
    fDescription: "الوصف",
    initial: "نسبة الإطلاق الأولى %",
    enabled: "مفعّل",
    targetsTitle: "المتاجر المستهدفة",
    targetsHelp: "متاجر تحصل دائمًا على {key} عند تفعيله، مهما كانت نسبة الإطلاق.",
    selected: "المحدد: {n}",
    saving: "جارٍ الحفظ…",
    saveTargets: "حفظ المستهدفين",
    filter: "ابحث عن متجر",
    unknown: "معرّفات مستهدفة ليست في قائمة المتاجر الحالية، وستبقى كما هي: {n}",
    noStores: "لا توجد متاجر مطابقة.",
  },
} satisfies Messages;

export function FeatureFlagsPage() {
  const tx = useT(STRINGS);
  const toast = useToast();
  const { can } = useAuth();
  const canManage = can(P.FEATURE_FLAGS_MANAGE);
  // Targeting picks from the store list, which is its own permission.
  const canTarget = canManage && can(P.WORKSPACES_VIEW);
  const { data, loading, error, refresh, setData } = useAsync(
    () => Promise.all([adminApi.listFlags(), canTarget ? adminApi.listWorkspaceRows(can) : Promise.resolve([] as AdminWorkspaceRow[])]),
    []
  );
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [targeting, setTargeting] = useState<FeatureFlag | null>(null);
  const [deleting, setDeleting] = useState<FeatureFlag | null>(null);

  const flags = useMemo(() => data?.[0] ?? [], [data]);
  const workspaces = data?.[1] ?? [];

  const upsert = (flag: FeatureFlag) =>
    setData((prev) => {
      if (!prev) throw new Error("Flags not loaded.");
      const list = prev[0].some((f) => f.id === flag.id) ? prev[0].map((f) => (f.id === flag.id ? flag : f)) : [...prev[0], flag].sort((a, b) => a.key.localeCompare(b.key));
      return [list, prev[1]];
    });

  const filtered = flags.filter((f) => {
    const q = query.trim().toLowerCase();
    return !q || f.key.includes(q) || f.description.toLowerCase().includes(q);
  });

  return (
    <div>
      <PageHeader
        title={tx.title}
        description={tx.description}
        actions={
          canManage && (
            <Button onClick={() => setCreating(true)} disabled={!data}>
              <Plus /> {tx.newFlag}
            </Button>
          )
        }
      />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <SearchInput value={query} onChange={setQuery} placeholder={tx.search} />
          <span className="text-sm text-ink-soft">
            {fmt(tx.enabledOf, { on: flags.filter((f) => f.enabled).length, all: flags.length })}
          </span>
        </div>
        {filtered.length === 0 ? (
          <EmptyBlock message={flags.length === 0 ? tx.empty : tx.noMatch} />
        ) : (
          <Panel flush>
            <ul className="divide-y divide-line">
              {filtered.map((flag) => (
                <FlagRow
                  key={flag.id}
                  flag={flag}
                  canManage={canManage}
                  onSaved={upsert}
                  onTargets={canTarget ? () => setTargeting(flag) : undefined}
                  onDelete={() => setDeleting(flag)}
                />
              ))}
            </ul>
          </Panel>
        )}
      </DataState>

      {creating && (
        <CreateFlagModal
          onClose={() => setCreating(false)}
          onSaved={(f) => {
            upsert(f);
            toast.success(fmt(tx.created, { key: f.key }));
            setCreating(false);
          }}
        />
      )}
      {targeting && (
        <TargetsModal
          flag={targeting}
          workspaces={workspaces}
          onClose={() => setTargeting(null)}
          onSaved={(f) => {
            upsert(f);
            toast.success(fmt(tx.targetsSaved, { key: f.key }));
            setTargeting(null);
          }}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title={fmt(tx.deleteTitle, { key: deleting?.key ?? "" })}
        description={tx.deleteHelp}
        confirmLabel={tx.deleteFlag}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await adminApi.deleteFlag(deleting.id);
          setData((prev) => {
            if (!prev) throw new Error("Flags not loaded.");
            return [prev[0].filter((f) => f.id !== deleting.id), prev[1]];
          });
          toast.success(tx.deleted);
          setDeleting(null);
        }}
      />
    </div>
  );
}

function FlagRow({
  flag,
  canManage,
  onSaved,
  onTargets,
  onDelete,
}: {
  flag: FeatureFlag;
  canManage: boolean;
  onSaved: (f: FeatureFlag) => void;
  onTargets?: () => void;
  onDelete: () => void;
}) {
  const tx = useT(STRINGS);
  const toast = useToast();
  const [rollout, setRollout] = useState(flag.rollout);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setRollout(flag.rollout);
  }, [flag.rollout]);

  async function persist(patch: Partial<Pick<FeatureFlag, "enabled" | "rollout">>, message: string) {
    setSaving(true);
    try {
      onSaved(await adminApi.changeFlag(flag.id, () => patch));
      toast.success(message);
    } catch (err) {
      setRollout(flag.rollout);
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const commitRollout = () => {
    if (rollout !== flag.rollout) void persist({ rollout }, fmt(tx.rolloutSet, { key: flag.key, n: rollout }));
  };

  return (
    <li className="grid grid-cols-1 items-center gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_16rem_auto]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Mono className="text-sm">{flag.key}</Mono>
          <StatusBadge tone={flag.enabled ? "success" : "neutral"} dot>
            {flag.enabled ? tx.on : tx.off}
          </StatusBadge>
          {flag.targetWorkspaceIds.length > 0 && (
            <StatusBadge tone="primary">
              {fmt(tx.targeted, { n: flag.targetWorkspaceIds.length })}
            </StatusBadge>
          )}
        </div>
        <p className="mt-1 text-sm text-ink-soft">{flag.description || tx.noDescription}</p>
        <p className="mt-0.5 text-xs text-ink-soft">{fmt(tx.updated, { when: formatRelative(flag.updatedAt) })}</p>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs">
          {canManage ? (
            <label htmlFor={`rollout-${flag.id}`} className="font-medium text-ink-soft">
              {tx.rollout}
            </label>
          ) : (
            <span className="font-medium text-ink-soft">{tx.rollout}</span>
          )}
          <span className="tabular font-semibold text-ink">{rollout}%</span>
        </div>
        {canManage && (
          <>
            <input
              id={`rollout-${flag.id}`}
              type="range"
              min={0}
              max={100}
              step={5}
              value={rollout}
              disabled={!flag.enabled || saving}
              onChange={(e) => setRollout(Number(e.target.value))}
              onPointerUp={commitRollout}
              onKeyUp={(e) => {
                if (e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End" || e.key.startsWith("Page")) commitRollout();
              }}
              className="range-primary mt-1 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            />
            <p className="text-xs text-ink-soft">{flag.enabled ? tx.always : tx.enableFirst}</p>
          </>
        )}
      </div>

      {canManage && (
        <div className="flex items-center gap-2 lg:justify-end">
          <Toggle
            label={fmt(tx.toggleLabel, { key: flag.key })}
            hideLabel
            checked={flag.enabled}
            disabled={saving}
            onChange={(v) => void persist({ enabled: v }, fmt(v ? tx.turnedOn : tx.turnedOff, { key: flag.key }))}
          />
          {onTargets && (
            <Button size="sm" variant="outline" onClick={onTargets}>
              <Target /> {tx.targets}
            </Button>
          )}
          <Button size="icon-sm" variant="ghost" aria-label={fmt(tx.deleteNamed, { key: flag.key })} onClick={onDelete}>
            <Trash2 className="text-danger" />
          </Button>
        </div>
      )}
    </li>
  );
}

function CreateFlagModal({ onClose, onSaved }: { onClose: () => void; onSaved: (f: FeatureFlag) => void }) {
  const tx = useT(STRINGS);
  const [form, setForm] = useState<FeatureFlagInput>({ key: "", description: "", enabled: false, rollout: 0, targetWorkspaceIds: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onSaved(await adminApi.saveFlag(form));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={tx.newTitle}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="flag-form" disabled={busy}>
            {busy ? tx.creating : tx.create}
          </Button>
        </>
      }
    >
      <form id="flag-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <TextField label={tx.key} required placeholder="checkout.one_page_v2" hint={tx.keyHint} value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} />
        <TextField label={tx.fDescription} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <TextField
          label={tx.initial}
          type="number"
          min={0}
          max={100}
          value={String(form.rollout)}
          onChange={(e) => setForm({ ...form, rollout: Number(e.target.value) })}
        />
        <Toggle label={tx.enabled} checked={form.enabled} onChange={(v) => setForm({ ...form, enabled: v })} />
      </form>
    </Modal>
  );
}

function TargetsModal({
  flag,
  workspaces,
  onClose,
  onSaved,
}: {
  flag: FeatureFlag;
  workspaces: AdminWorkspaceRow[];
  onClose: () => void;
  onSaved: (f: FeatureFlag) => void;
}) {
  const tx = useT(STRINGS);
  const [selected, setSelected] = useState<Set<string>>(new Set(flag.targetWorkspaceIds));
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const known = new Set(workspaces.map((w) => w.workspace.id));
  const unknownIds = flag.targetWorkspaceIds.filter((id) => !known.has(id));
  const visible = workspaces.filter(({ workspace }) => {
    const q = query.trim().toLowerCase();
    return !q || workspace.name.toLowerCase().includes(q) || workspace.slug.includes(q);
  });

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      // Only the ticks changed here, on the targets as they stand now.
      const before = new Set(flag.targetWorkspaceIds);
      const added = [...selected].filter((id) => !before.has(id));
      const removed = new Set([...before].filter((id) => !selected.has(id)));
      onSaved(
        await adminApi.changeFlag(flag.id, (now) => ({
          targetWorkspaceIds: [...new Set([...now.targetWorkspaceIds.filter((id) => !removed.has(id)), ...added])],
        }))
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
      title={tx.targetsTitle}
      description={fmt(tx.targetsHelp, { key: flag.key })}
      footer={
        <>
          <span className="me-auto text-sm text-ink-soft">{fmt(tx.selected, { n: selected.size })}</span>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? tx.saving : tx.saveTargets}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {error && <Alert variant="danger">{error}</Alert>}
        <Input type="search" placeholder={tx.filter} aria-label={tx.filter} value={query} onChange={(e) => setQuery(e.target.value)} />
        {unknownIds.length > 0 && (
          <p className="text-xs text-ink-soft">
            {fmt(tx.unknown, { n: unknownIds.length })}
          </p>
        )}
        <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-[0.875rem] border border-line">
          {visible.length === 0 ? (
            <li className="px-3 py-4 text-center text-sm text-ink-soft">{tx.noStores}</li>
          ) : (
            visible.map(({ workspace, subscription }) => (
              <li key={workspace.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-primary-soft/50">
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--color-primary)]"
                    checked={selected.has(workspace.id)}
                    onChange={() => toggle(workspace.id)}
                  />
                  <span className="min-w-0 flex-1 truncate text-ink">{workspace.name}</span>
                  <span className="text-xs text-ink-soft">{subscription?.planName ?? ""}</span>
                </label>
              </li>
            ))
          )}
        </ul>
      </div>
    </Modal>
  );
}
