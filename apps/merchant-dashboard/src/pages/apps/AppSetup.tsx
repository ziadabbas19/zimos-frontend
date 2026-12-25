import { lazy, Suspense, useState, type ReactNode } from "react";
import { Alert, Card } from "@store-builder/ui";
import type { TrackingPixelPlatform } from "@store-builder/api-client";
import { PageLoader } from "@/components/DataState";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useT, type Messages } from "@/i18n/LocaleContext";
import type { ConnectionApp } from "./appCatalog";
import type { AppState } from "./useAppLibrary";
import { GoogleSheetsSetup } from "./GoogleSheetsSetup";
import { OtherCourierGuide } from "./OtherCourierGuide";
import { WebhookGuide } from "./WebhookGuide";
import { webhookApp } from "./webhookApps";

/**
 * The connection itself, in the app's own dialog: the very forms the settings,
 * the payments, the shipping and the marketing pages show, so a store is
 * connected in one way wherever it is done from. Each is loaded when its app
 * is opened.
 */
const CarrierConnection = lazy(() => import("@/pages/shipping/CarrierConnectionsSection").then((m) => ({ default: m.CarrierConnection })));
const CouriersSection = lazy(() => import("@/pages/shipping/CouriersSection").then((m) => ({ default: m.CouriersSection })));
const GatewayConnection = lazy(() => import("@/pages/payments/PaymentsPage").then((m) => ({ default: m.GatewayConnection })));
const ManualMethodsSection = lazy(() => import("@/pages/payments/ManualMethodsSection").then((m) => ({ default: m.ManualMethodsSection })));
const TrackingPixelsSection = lazy(() => import("@/pages/marketing/TrackingPixelsSection").then((m) => ({ default: m.TrackingPixelsSection })));
const WhatsappSection = lazy(() => import("@/pages/settings/WhatsappSection").then((m) => ({ default: m.WhatsappSection })));
const WhatsAppMessageSection = lazy(() => import("@/pages/settings/WhatsAppMessageSection").then((m) => ({ default: m.WhatsAppMessageSection })));
const OrderEmailsSection = lazy(() => import("@/pages/settings/OrderEmailsSection").then((m) => ({ default: m.OrderEmailsSection })));
const AssistantsPanel = lazy(() => import("@/pages/settings/AssistantsPanel").then((m) => ({ default: m.AssistantsPanel })));
const StoreApiKeys = lazy(() => import("@/pages/settings/DevelopersSection").then((m) => ({ default: m.StoreApiKeys })));
const StoreWebhooks = lazy(() => import("@/pages/settings/DevelopersSection").then((m) => ({ default: m.StoreWebhooks })));

const STRINGS = {
  en: { forbidden: "Your role can't change this. Ask the store owner or a workspace manager." },
  ar: { forbidden: "دورك لا يسمح بتغيير هذا. اطلبه من صاحب المتجر أو مديره." },
} satisfies Messages;

/** `onChanged`: something was connected or removed, so the app's state is read again. */
export function AppSetup({ app, state, onChanged }: { app: ConnectionApp; state: AppState; onChanged: () => void }) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Setup app={app} state={state} onChanged={onChanged} />
    </Suspense>
  );
}

function Setup({ app, state, onChanged }: { app: ConnectionApp; state: AppState; onChanged: () => void }): ReactNode {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const [forbidden, setForbidden] = useState(false);
  if (forbidden) return <Alert>{t.forbidden}</Alert>;
  const onForbidden = () => setForbidden(true);

  if ("provider" in app.mark) {
    const Connection = app.category === "shipping" ? CarrierConnection : GatewayConnection;
    return <Connection code={app.mark.provider} onChanged={onChanged} />;
  }
  if ("platform" in app.mark) return <TrackingPixelsSection platform={app.mark.platform as TrackingPixelPlatform} onChanged={onChanged} />;

  switch (app.id) {
    case "other-courier":
      return <OtherCourierGuide />;
    case "own-couriers":
      return <CouriersSection />;
    case "instapay":
    case "wallets":
      return <ManualMethodsSection workspaceId={workspaceId} only={app.id === "wallets" ? "wallet" : "instapay"} onChanged={onChanged} />;
    case "whatsapp":
      return (
        <div className="space-y-6">
          <WhatsappSection onChanged={onChanged} />
          <WhatsAppMessageSection />
        </div>
      );
    case "order-emails":
      return <OrderEmailsSection />;
    case "claude":
    case "chatgpt":
      return (
        <Card className="gap-0 p-4 sm:p-5">
          <AssistantsPanel start={app.id} onForbidden={onForbidden} onChanged={onChanged} />
        </Card>
      );
    case "api":
      return (
        <Card className="gap-0 p-4 sm:p-5">
          <StoreApiKeys onForbidden={onForbidden} onChanged={onChanged} />
        </Card>
      );
    default: {
      const sheets = app.id === "google-sheets";
      const list = (
        <Card className="gap-0 p-4 sm:p-5">
          <StoreWebhooks match={(url) => webhookApp(url) === app.id} adding={!sheets} onForbidden={onForbidden} onChanged={onChanged} />
        </Card>
      );
      if (!sheets) {
        return (
          <div className="space-y-4">
            <WebhookGuide app={app.id as "zapier" | "make" | "n8n" | "webhooks"} />
            {list}
          </div>
        );
      }
      // The sheet connected comes first; the steps stay under it, for another one.
      return (
        <div className="space-y-4">
          {state !== "none" && list}
          <GoogleSheetsSetup onConnected={onChanged} />
        </div>
      );
    }
  }
}
