import { ANALYTICS_BOARD_ENABLED, STORE_REPORTS_ENABLED } from "@/lib/features";
import { StoreReportsMenu } from "@/pages/analytics/storeReports/StoreReportsMenu";
import { useSearchParams } from "react-router-dom";
import { FilterTabs } from "@/components/FilterTabs";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/Toast";
import { formatWindow } from "@/lib/analytics";
import { useReportRange } from "@/lib/reportRange";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { CustomersTab, DeliveryTab, ProductsTab } from "./DetailTabs";
import { BoardTab } from "../board/BoardTab";
import { DateRangeControl } from "./DateRangeControl";
import { Insights } from "./Insights";
import { OverviewTab } from "./OverviewTab";
import { ExportButton } from "./parts";

const STRINGS = {
  en: {
    title: "Analytics",
    description: "Sales, products, delivery and customers for the dates you pick.",
    tabs: "Report",
    overview: "Overview",
    products: "Products",
    delivery: "Delivery",
    customers: "Customers",
  },
  ar: {
    title: "التحليلات",
    description: "المبيعات والمنتجات والتوصيل والعملاء للفترة التي تختارها.",
    tabs: "التقرير",
    overview: "نظرة عامة",
    products: "المنتجات",
    delivery: "التوصيل",
    customers: "العملاء",
  },
} satisfies Messages;

type Tab = "overview" | "products" | "delivery" | "customers";
const TABS: Tab[] = ["overview", "products", "delivery", "customers"];

export function ReportsPage() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const { range, setPreset, setDays, setCompare, refresh } = useReportRange();
  const requested = params.get("tab") as Tab | null;
  const tab: Tab = requested && TABS.includes(requested) ? requested : "overview";

  function selectTab(next: Tab) {
    setParams(
      (prev) => {
        const copy = new URLSearchParams(prev);
        if (next === "overview") copy.delete("tab");
        else copy.set("tab", next);
        return copy;
      },
      { replace: true }
    );
  }

  return (
    <div>
      <PageHeader
        title={t.title}
        description={t.description}
        detail={formatWindow(range.from, range.to)}
        actions={
          tab === "overview" ? (
            <ExportButton workspaceId={workspaceId} report="sales" range={range} onError={toast.error} />
          ) : undefined
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          label={t.tabs}
          value={tab}
          onChange={selectTab}
          tabs={TABS.map((value) => ({ value, label: t[value] }))}
        />
        <DateRangeControl
          range={range}
          onPreset={setPreset}
          onDays={setDays}
          onCompare={setCompare}
          showCompare={tab === "overview"}
        />
      </div>

      {tab === "overview" && (
        <div className="space-y-5">
          {ANALYTICS_BOARD_ENABLED ? (
            <BoardTab workspaceId={workspaceId} range={range} onRefresh={refresh} />
          ) : (
            <>
              <Insights workspaceId={workspaceId} range={range} />
              <OverviewTab workspaceId={workspaceId} range={range} />
            </>
          )}
        </div>
      )}
      {tab === "products" && <ProductsTab workspaceId={workspaceId} range={range} onError={toast.error} />}
      {tab === "delivery" && <DeliveryTab workspaceId={workspaceId} range={range} onError={toast.error} />}
      {tab === "customers" && <CustomersTab workspaceId={workspaceId} range={range} onError={toast.error} />}

      {/* The accounting and stock reports that have their own pages (lib/features). */}
      {STORE_REPORTS_ENABLED && <StoreReportsMenu />}
    </div>
  );
}
