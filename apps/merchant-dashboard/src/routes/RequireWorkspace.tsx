import { Navigate, Outlet } from "react-router-dom";
import { useWorkspace } from "@/context/WorkspaceContext";
import { PageLoader } from "@/components/DataState";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { useStoreFromLink } from "@/lib/useStoreFromLink";
import { LoadUnavailable } from "./ProtectedRoute";

const STRINGS = {
  en: {
    title: "We couldn't load your stores",
    body: "Your stores are safe. The connection to Zimos dropped or the server is busy. Try again in a moment.",
  },
  ar: {
    title: "تعذّر تحميل متاجرك",
    body: "متاجرك بأمان. انقطع الاتصال بزيموس أو أن الخادم مشغول، فحاول مرة أخرى بعد لحظات.",
  },
} satisfies Messages;

/** The store list could not be read. Said in place, so the address asked for is still there once it can. */
export function StoresUnavailable() {
  const t = useT(STRINGS);
  const { refresh } = useWorkspace();
  return <LoadUnavailable title={t.title} body={t.body} onRetry={() => refresh()} />;
}

export function RequireWorkspace() {
  const { loading, error, workspaces, currentWorkspace } = useWorkspace();
  // ?workspace=<id> on any page (a device notification's link) opens that store, when it is one of the user's.
  useStoreFromLink();

  if (loading) {
    return (
      <div className="min-h-screen">
        <PageLoader />
      </div>
    );
  }

  if (error && workspaces.length === 0) return <StoresUnavailable />;

  if (workspaces.length === 0 || !currentWorkspace) {
    return <Navigate to="/workspaces" replace />;
  }

  return <Outlet />;
}
