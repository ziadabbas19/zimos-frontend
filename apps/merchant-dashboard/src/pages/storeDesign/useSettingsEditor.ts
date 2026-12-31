import { useState } from "react";
import { ApiError, type Workspace } from "@store-builder/api-client";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useErrorMessage } from "@/lib/errorMessages";
import { latestWorkspace } from "@/lib/themeSettingsSave";
import { useReportDirty } from "@/lib/useUnsavedGuard";
import { useToast } from "@/components/Toast";

/**
 * Role keys that carry website.edit (SYSTEM_ROLES in the backend's
 * core/security/permissions.js) — what PATCH /workspaces/:id asks for. The
 * dashboard only sees the role key, so a 403 on save also flips a tab to
 * read-only.
 */
const EDITOR_ROLES: ReadonlySet<string> = new Set(["owner", "workspace_manager", "editor"]);

/** Whether two parts of a draft are not the same. */
export const differs = (a: unknown, b: unknown): boolean => JSON.stringify(a) !== JSON.stringify(b);

const isGroup = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** `latest` with the fields that were changed here, and only those, put on it. */
function withChanges<T>(latest: T, saved: T, draft: T): T {
  if (!differs(draft, saved)) return latest;
  if (!isGroup(latest) || !isGroup(saved) || !isGroup(draft)) return draft;
  const keys = new Set([...Object.keys(latest), ...Object.keys(draft)]);
  // A key that is not here is one taken out here, or one added elsewhere since.
  const kept = [...keys].filter((key) => key in draft || !(key in saved));
  return Object.fromEntries(kept.map((key) => [key, key in draft ? withChanges(latest[key], saved[key], draft[key]) : latest[key]])) as T;
}

/**
 * The draft / saved / saving / error state every store-settings tab shares:
 * `read` picks the tab's slice out of the workspace settings blob, `write`
 * saves a draft and answers with the updated workspace. It is handed what was
 * saved too, for a tab over two settings that sends only the one that changed.
 *
 * The API stores each setting whole, and tabs share some of them. So a save
 * reads the store first and puts only the fields changed here on it: what
 * another tab or a teammate saved since this one was opened stays.
 */
export function useSettingsEditor<T>(
  read: (settings: Record<string, unknown>) => T,
  write: (draft: T, saved: T) => Promise<Workspace>,
  savedMessage: string
) {
  const { currentWorkspace, refresh, applySavedWorkspace } = useWorkspace();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const settingsOf = (w: { settings?: unknown } | null | undefined) => (w?.settings ?? {}) as Record<string, unknown>;

  const [saved, setSaved] = useState<T>(() => read(settingsOf(currentWorkspace)));
  const [draft, setDraft] = useState<T>(saved);
  const [saving, setSaving] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editable = EDITOR_ROLES.has(currentWorkspace?.role ?? "") && !forbidden;
  const dirty = differs(draft, saved);
  // Leaving the page with an edit that is not saved asks first (lib/useUnsavedGuard).
  useReportDirty(editable && dirty);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const latest = read(settingsOf(await latestWorkspace(currentWorkspace?.id ?? "")));
      const workspace = await write(withChanges(latest, saved, draft), latest);
      const next = read(settingsOf(workspace));
      setSaved(next);
      setDraft(next);
      // At once, not when the refresh lands: two tabs may share a setting, and the next one must not open on the old copy.
      applySavedWorkspace(workspace);
      toast.success(savedMessage);
      void refresh({ silent: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setForbidden(true);
        setDraft(saved);
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  return {
    ready: !!currentWorkspace,
    draft,
    setDraft,
    saved,
    dirty,
    saving,
    editable,
    forbidden,
    error,
    save,
    reset: () => {
      setDraft(saved);
      setError(null);
    },
  };
}
