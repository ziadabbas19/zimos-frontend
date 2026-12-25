import { useState } from "react";
import { appsSetInstalled } from "@store-builder/api-client";
import { useToast } from "@/components/Toast";
import { fmt, textIn, useLocale, useT } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { useErrorMessage } from "@/lib/errorMessages";
import { seedInstalledApps } from "@/lib/installedApps";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { APP_STRINGS } from "./appStrings";
import type { FeatureApp } from "./appCatalog";

/** Adding a feature to the store and removing it. The menu follows at once (lib/installedApps). */
export function useInstall() {
  const t = useT(APP_STRINGS);
  const { locale } = useLocale();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [busy, setBusy] = useState<string | null>(null);

  async function install(app: FeatureApp) {
    setBusy(app.id);
    try {
      const { apps } = await appsSetInstalled(apiClient, workspaceId, app.id, true);
      seedInstalledApps(workspaceId, apps);
      toast.success(fmt(app.onRemove === "stops" ? t.installedOffToast : t.installedToast, { name: textIn(app.name, locale) }));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  /** Rejects with the message to show in the dialog that asked. */
  async function remove(app: FeatureApp) {
    try {
      const { apps, stopped } = await appsSetInstalled(apiClient, workspaceId, app.id, false);
      seedInstalledApps(workspaceId, apps);
      toast.success(fmt(stopped ? t.removedOffToast : t.removedToast, { name: textIn(app.name, locale) }));
    } catch (err) {
      throw new Error(errorMessage(err));
    }
  }

  return { busy, install, remove };
}
