import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { BillingCycle, BusinessType, Workspace } from "@store-builder/api-client";
import { getErrorMessage } from "@/lib/errors";
import { apiClient } from "@/lib/apiClient";
import { CURRENT_WORKSPACE_KEY } from "@/lib/currentWorkspace";
import { MULTI_ACCOUNT_ENABLED } from "@/lib/features";
import { setStoreZone } from "@/lib/reportRange";
import { noteStore } from "@/lib/savedAccounts";
import { storeLogoOf } from "@/lib/storeIcon";
import { useAuth } from "./AuthContext";

/**
 * The outcome of creating a store. `addressError` is set when the store was
 * created but the address the merchant picked could not be applied — the store
 * still exists, under the address the backend generated, so this is something
 * to explain rather than an error to throw.
 */
export interface CreateWorkspaceResult {
  workspace: Workspace;
  addressError?: string;
}

export interface NewStoreDetails {
  plan?: { planId: string; billingCycle?: BillingCycle };
  businessType?: BusinessType | null;
  businessTypeOther?: string | null;
  /** The code of the invite link they signed up from (lib/referralInvite). */
  referralCode?: string;
}

interface WorkspaceContextValue {
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  loading: boolean;
  /** Why the store list could not be read, while there is none to show: an empty list then says nothing about the stores. */
  error?: unknown;
  selectWorkspace: (workspaceId: string) => void;
  /**
   * `plan`: one of the public plans, while the server requires plans (see GET /auth/signup-options).
   * `businessType`: what the store sells (optional), with `businessTypeOther` for "other".
   */
  createWorkspace: (name: string, slug?: string, details?: NewStoreDetails) => Promise<CreateWorkspaceResult>;
  /**
   * Re-read the workspace list. `silent` keeps the current list on screen —
   * without it `loading` flips and RequireWorkspace swaps the whole layout
   * for the Z loader, which is wrong after an in-page save. A silent read that
   * fails throws; the other one keeps the reason in `error`.
   */
  refresh: (opts?: { silent?: boolean }) => Promise<void>;
  /**
   * Put a workspace the API just returned from a save into the list, so every
   * screen reads what the server now holds — without a re-read, which would
   * flip `loading` (see `refresh`).
   */
  applySavedWorkspace: (workspace: Workspace) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | null>(
    () => localStorage.getItem(CURRENT_WORKSPACE_KEY)
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  // The list asked for while the account is still being read on a page load:
  // it needs only the session this device holds, so it does not wait for
  // /auth/me. Used once, by the first read after the account is known.
  const early = useRef<Promise<Workspace[]> | null>(null);

  const refresh = async (opts?: { silent?: boolean }) => {
    // Auth is still resolving on a fresh page load — stay in the loading state
    // rather than briefly reporting "no workspaces" (which bounces deep links
    // and refreshes to the workspace picker).
    if (status === "loading") {
      setLoading(true);
      if (!early.current && apiClient.isAuthenticated()) {
        early.current = apiClient.listWorkspaces();
        // Read (or dropped) once the account is known; a failure here is retried then.
        early.current.catch(() => undefined);
      }
      return;
    }
    const head = early.current;
    early.current = null;
    if (status !== "authenticated") {
      setWorkspaces([]);
      setError(null);
      setLoading(false);
      return;
    }
    if (!opts?.silent) setLoading(true);
    try {
      const list = await (head ? head.catch(() => apiClient.listWorkspaces()) : apiClient.listWorkspaces());
      setWorkspaces(list);
      setError(null);
      // Functional update: `refresh` is often called from a closure captured
      // before a selection changed (createWorkspace selects, then refreshes),
      // and must not overwrite that newer selection with list[0].
      setCurrentWorkspaceId((prev) => {
        // Another account's store, kept from before this one signed in: not a choice made here.
        const stale = MULTI_ACCOUNT_ENABLED && !opts?.silent && !list.some((workspace) => workspace.id === prev);
        if ((prev && !stale) || list.length === 0) return prev;
        localStorage.setItem(CURRENT_WORKSPACE_KEY, list[0].id);
        return list[0].id;
      });
    } catch (err) {
      if (opts?.silent) throw err;
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // The sign-in page lists this device's accounts by their stores (AccountChooser).
  const open = workspaces.find((w) => w.id === currentWorkspaceId);
  // During render, as the language is: the periods this same render asks for already run by this store's days.
  setStoreZone(open?.timezone);
  const openName = open?.name;
  const openLogo = storeLogoOf(open);
  useEffect(() => {
    if (MULTI_ACCOUNT_ENABLED && user && openName) noteStore(user.id, { name: openName, logo: openLogo });
  }, [user, openName, openLogo]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspaces,
      currentWorkspace: workspaces.find((w) => w.id === currentWorkspaceId) ?? null,
      loading,
      error,
      selectWorkspace(workspaceId) {
        setCurrentWorkspaceId(workspaceId);
        localStorage.setItem(CURRENT_WORKSPACE_KEY, workspaceId);
      },
      /**
       * Two calls, because `POST /workspaces` takes only a name and derives the
       * address itself — there is no way to hand it one. So the store is
       * created, then moved to the address the merchant chose.
       *
       * The move is allowed to fail without failing the whole thing. By the
       * time it runs the store exists, and throwing would leave the merchant
       * looking at an error beside a store that had in fact been created. A
       * clash here means someone took the address between the last check and
       * the write, which is rare but not impossible.
       *
       * The list is then re-read rather than extended with the POST response:
       * that response carries no `role`, and every role-gated screen (Shipping,
       * Payments, the confirmation queue, ...) would treat the creator as a
       * non-owner until the next reload. The re-read is silent and awaited, so
       * the picker still shows its "creating" state and the new store is in the
       * list, with its role, before anything navigates into it.
       */
      async createWorkspace(name, slug, details = {}) {
        const created = await apiClient.createWorkspace(name, details);
        let workspace = created;
        let addressError: string | undefined;

        if (slug && slug !== created.slug) {
          try {
            workspace = await apiClient.updateWorkspace(created.id, { slug });
          } catch (err) {
            addressError = getErrorMessage(err);
          }
        }

        setCurrentWorkspaceId(workspace.id);
        localStorage.setItem(CURRENT_WORKSPACE_KEY, workspace.id);
        try {
          await refresh({ silent: true });
        } catch {
          // The store exists; don't fail creation over the re-read. Fall back to
          // the POST response so it is at least listed and selectable.
          setWorkspaces((prev) =>
            prev.some((w) => w.id === workspace.id) ? prev : [...prev, workspace]
          );
        }
        return { workspace, addressError };
      },
      refresh,
      applySavedWorkspace(saved) {
        // A PATCH response carries no `role` or `permissions`; keep the ones the
        // list read gave, or every role-gated screen would treat the merchant
        // as a non-owner.
        setWorkspaces((prev) =>
          prev.map((w) => (w.id === saved.id ? { ...w, ...saved, role: w.role, permissions: w.permissions } : w))
        );
      },
    }),
    [workspaces, currentWorkspaceId, loading, error]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within a WorkspaceProvider");
  return ctx;
}
