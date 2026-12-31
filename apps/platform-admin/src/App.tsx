import { lazy, type ReactNode } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { STORE_TRAFFIC_ENABLED } from "@/lib/features";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { PerRecord } from "@/routes/PerRecord";
import { RequirePermission } from "@/routes/RequirePermission";
import { ToastProvider } from "@/components/Toast";
import { AdminLayout } from "@/components/AdminLayout";
import { LoginPage } from "@/pages/LoginPage";
import { ANY_CONSOLE_ACCOUNT, P, PAYMENT_METHODS_PAGE, type PermissionCheck } from "@/lib/permissions";

// Every page is code-split, as in the merchant dashboard: the first load brings
// the frame and the page asked for. AdminLayout waits for the page inside it.
const NotificationsPage = lazy(() => import("@/pages/NotificationsPage").then((m) => ({ default: m.NotificationsPage })));
const SiteTrafficPage = lazy(() => import("@/pages/SiteTrafficPage").then((m) => ({ default: m.SiteTrafficPage })));
const StoreTrafficPage = lazy(() => import("@/pages/StoreTrafficPage").then((m) => ({ default: m.StoreTrafficPage })));
const OverviewPage = lazy(() => import("@/pages/OverviewPage").then((m) => ({ default: m.OverviewPage })));
const WorkspacesPage = lazy(() => import("@/pages/WorkspacesPage").then((m) => ({ default: m.WorkspacesPage })));
const WorkspaceDetailPage = lazy(() => import("@/pages/WorkspaceDetailPage").then((m) => ({ default: m.WorkspaceDetailPage })));
const UsersPage = lazy(() => import("@/pages/UsersPage").then((m) => ({ default: m.UsersPage })));
const UserDetailPage = lazy(() => import("@/pages/UserDetailPage").then((m) => ({ default: m.UserDetailPage })));
const SubscriptionsPage = lazy(() => import("@/pages/SubscriptionsPage").then((m) => ({ default: m.SubscriptionsPage })));
const PlansPage = lazy(() => import("@/pages/PlansPage").then((m) => ({ default: m.PlansPage })));
const PaymentProofsPage = lazy(() => import("@/pages/PaymentProofsPage").then((m) => ({ default: m.PaymentProofsPage })));
const WalletRefundsPage = lazy(() => import("@/pages/WalletRefundsPage").then((m) => ({ default: m.WalletRefundsPage })));
const PaymentProofPage = lazy(() => import("@/pages/PaymentProofPage").then((m) => ({ default: m.PaymentProofPage })));
const PaymentMethodsPage = lazy(() => import("@/pages/PaymentMethodsPage").then((m) => ({ default: m.PaymentMethodsPage })));
const TemplatesPage = lazy(() => import("@/pages/TemplatesPage").then((m) => ({ default: m.TemplatesPage })));
const SuppliersPage = lazy(() => import("@/pages/SuppliersPage").then((m) => ({ default: m.SuppliersPage })));
const AppsPage = lazy(() => import("@/pages/AppsPage").then((m) => ({ default: m.AppsPage })));
const ProvidersPage = lazy(() => import("@/pages/ProvidersPage").then((m) => ({ default: m.ProvidersPage })));
const CarrierAreasPage = lazy(() => import("@/pages/CarrierAreasPage").then((m) => ({ default: m.CarrierAreasPage })));
const ThemesPage = lazy(() => import("@/pages/ThemesPage").then((m) => ({ default: m.ThemesPage })));
const FraudSignalsPage = lazy(() => import("@/pages/FraudSignalsPage").then((m) => ({ default: m.FraudSignalsPage })));
const BlocklistPage = lazy(() => import("@/pages/BlocklistPage").then((m) => ({ default: m.BlocklistPage })));
const TicketsPage = lazy(() => import("@/pages/TicketsPage").then((m) => ({ default: m.TicketsPage })));
const SuggestionsPage = lazy(() => import("@/pages/SuggestionsPage").then((m) => ({ default: m.SuggestionsPage })));
const TicketDetailPage = lazy(() => import("@/pages/TicketDetailPage").then((m) => ({ default: m.TicketDetailPage })));
const AnnouncementsPage = lazy(() => import("@/pages/AnnouncementsPage").then((m) => ({ default: m.AnnouncementsPage })));
const ServiceListingsPage = lazy(() => import("@/pages/ServiceListingsPage").then((m) => ({ default: m.ServiceListingsPage })));
const FeatureFlagsPage = lazy(() => import("@/pages/FeatureFlagsPage").then((m) => ({ default: m.FeatureFlagsPage })));
const AuditLogPage = lazy(() => import("@/pages/AuditLogPage").then((m) => ({ default: m.AuditLogPage })));
const SystemHealthPage = lazy(() => import("@/pages/SystemHealthPage").then((m) => ({ default: m.SystemHealthPage })));
const AdminUsersPage = lazy(() => import("@/pages/AdminUsersPage").then((m) => ({ default: m.AdminUsersPage })));
const AgentsPage = lazy(() => import("@/pages/AgentsPage").then((m) => ({ default: m.AgentsPage })));
const AgentDetailPage = lazy(() => import("@/pages/AgentDetailPage").then((m) => ({ default: m.AgentDetailPage })));
const MyReferralsPage = lazy(() => import("@/pages/MyReferralsPage").then((m) => ({ default: m.MyReferralsPage })));
const ReferralCodesPage = lazy(() => import("@/pages/ReferralCodesPage").then((m) => ({ default: m.ReferralCodesPage })));
const ReferralCodeDetailPage = lazy(() => import("@/pages/ReferralCodeDetailPage").then((m) => ({ default: m.ReferralCodeDetailPage })));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })));
const PlatformSettingsPage = lazy(() => import("@/pages/PlatformSettingsPage").then((m) => ({ default: m.PlatformSettingsPage })));

/** A console page that needs `permission` (the view key its endpoints check). */
function gated(permission: PermissionCheck, element: ReactNode) {
  return <RequirePermission permission={permission}>{element}</RequirePermission>;
}

/** The same for a page about one record: nothing typed for one is carried to the next. */
function gatedRecord(permission: PermissionCheck, element: ReactNode) {
  return gated(permission, <PerRecord>{element}</PerRecord>);
}

export default function App() {
  return (
    <LocaleProvider>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<AdminLayout />}>
                  <Route path="/" element={gated(P.OVERVIEW_VIEW, <OverviewPage />)} />
                  <Route path="/workspaces" element={gated(P.WORKSPACES_VIEW, <WorkspacesPage />)} />
                  <Route path="/workspaces/:id" element={gatedRecord(P.WORKSPACES_VIEW, <WorkspaceDetailPage />)} />
                  <Route path="/users" element={gated(P.WORKSPACES_VIEW, <UsersPage />)} />
                  <Route path="/users/:id" element={gatedRecord(P.WORKSPACES_VIEW, <UserDetailPage />)} />
                  <Route path="/subscriptions" element={gated(P.SUBSCRIPTIONS_VIEW, <SubscriptionsPage />)} />
                  <Route path="/notifications" element={gated(ANY_CONSOLE_ACCOUNT, <NotificationsPage />)} />
          <Route path="/site-traffic" element={gated(P.OVERVIEW_VIEW, <SiteTrafficPage />)} />
                  {STORE_TRAFFIC_ENABLED && <Route path="/store-traffic" element={gated(P.WORKSPACES_VIEW, <StoreTrafficPage />)} />}
                  <Route path="/plans" element={gated(P.PLANS_VIEW, <PlansPage />)} />
                  <Route path="/payment-proofs" element={gated(P.PAYMENTS_RECORD, <PaymentProofsPage />)} />
                  <Route path="/wallet-refunds" element={gated(P.PAYMENTS_RECORD, <WalletRefundsPage />)} />
                  <Route path="/payment-proofs/:id" element={gatedRecord(P.PAYMENTS_RECORD, <PaymentProofPage />)} />
                  <Route path="/payment-methods" element={gated(PAYMENT_METHODS_PAGE, <PaymentMethodsPage />)} />
                  <Route path="/agents" element={gated(P.AGENTS_VIEW, <AgentsPage />)} />
                  <Route path="/agents/:id" element={gatedRecord(P.AGENTS_VIEW, <AgentDetailPage />)} />
                  <Route path="/referral-codes" element={gated(P.AGENTS_VIEW, <ReferralCodesPage />)} />
                  <Route path="/referral-codes/:id" element={gatedRecord(P.AGENTS_VIEW, <ReferralCodeDetailPage />)} />
                  <Route path="/my-referrals" element={gated(P.REFERRALS_VIEW_OWN, <MyReferralsPage />)} />
                  <Route path="/templates" element={gated(P.TEMPLATES_VIEW, <TemplatesPage />)} />
                  <Route path="/themes" element={gated(P.TEMPLATES_VIEW, <ThemesPage />)} />
                  <Route path="/suppliers" element={gated(P.TEMPLATES_VIEW, <SuppliersPage />)} />
                  <Route path="/apps" element={gated(P.TEMPLATES_VIEW, <AppsPage />)} />
                  <Route path="/carriers" element={gated(P.PROVIDERS_VIEW, <ProvidersPage kind="carrier" />)} />
                  <Route path="/carriers/:code/areas" element={gatedRecord(P.PROVIDERS_VIEW, <CarrierAreasPage />)} />
                  <Route path="/payment-gateways" element={gated(P.PROVIDERS_VIEW, <ProvidersPage kind="payment" />)} />
                  <Route path="/whatsapp-numbers" element={gated(P.PROVIDERS_VIEW, <ProvidersPage kind="whatsapp" />)} />
                  <Route path="/fraud-signals" element={gated(P.RISK_VIEW, <FraudSignalsPage />)} />
                  <Route path="/blocklist" element={gated(P.RISK_VIEW, <BlocklistPage />)} />
                  <Route path="/tickets" element={gated(P.SUPPORT_VIEW, <TicketsPage />)} />
                  <Route path="/suggestions" element={gated(P.SUPPORT_VIEW, <SuggestionsPage />)} />
                  <Route path="/tickets/:id" element={gatedRecord(P.SUPPORT_VIEW, <TicketDetailPage />)} />
                  <Route path="/announcements" element={gated(P.ANNOUNCEMENTS_VIEW, <AnnouncementsPage />)} />
                  <Route path="/service-listings" element={gated(P.SERVICE_LISTINGS_VIEW, <ServiceListingsPage />)} />
                  <Route path="/feature-flags" element={gated(P.FEATURE_FLAGS_VIEW, <FeatureFlagsPage />)} />
                  <Route path="/audit-log" element={gated(P.AUDIT_LOG_VIEW, <AuditLogPage />)} />
                  <Route path="/system-health" element={gated(P.SYSTEM_VIEW, <SystemHealthPage />)} />
                  <Route path="/admin-users" element={gated(P.ADMINS_VIEW, <AdminUsersPage />)} />
                  <Route path="/platform-settings" element={gated(P.PLATFORM_SETTINGS_VIEW, <PlatformSettingsPage />)} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Route>
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </LocaleProvider>
  );
}
