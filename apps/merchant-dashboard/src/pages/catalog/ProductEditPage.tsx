import { useNavigate, useParams } from "react-router-dom";
import { Card } from "@store-builder/ui";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { formatProductCode } from "@/lib/format";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { PageHeader } from "@/components/PageHeader";
import { DataState } from "@/components/DataState";
import { StatusBadge } from "@/components/StatusBadge";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useCatalogLabels } from "./catalogLabels";
import { ProductDetailsForm } from "./components/ProductDetailsForm";
import { ProductImagesSection } from "./components/ProductImagesSection";
import { ProductVideoSection, isVideoMedia } from "./components/ProductVideoSection";
import { VariantsSection } from "./components/VariantsSection";
import { OffersSection } from "./components/OffersSection";
import { ProductCollectionsSection } from "./components/ProductCollectionsSection";
import { CustomFieldsSection } from "./components/CustomFieldsSection";
import { MenuOptionsSection } from "./components/MenuOptionsSection";
import { PreorderSection } from "./components/PreorderSection";
import { PurchaseLimitsSection } from "./components/PurchaseLimitsSection";
import { LocationStockSection } from "./components/LocationStockSection";
import { StockHistorySection } from "./components/StockHistorySection";
import { ProductSizeChartNote } from "@/pages/sizeCharts/ProductSizeChartNote";
import { ProductSpecsSection } from "@/pages/productSpecs/ProductSpecsSection";
import { ProductQuestionsSection } from "@/pages/questions/ProductQuestionsSection";
import {
  PREORDERS_ENABLED,
  PRODUCT_QUESTIONS_ENABLED,
  PRODUCT_SPECS_ENABLED,
  PURCHASE_LIMITS_ENABLED,
  SIZE_CHARTS_ENABLED,
  STOCK_LOCATIONS_ENABLED,
  STOCK_HISTORY_ENABLED,
} from "@/lib/features";
import type { CatalogProduct } from "@store-builder/api-client";
import { ProductPageSettingsSection } from "./components/ProductPageSettingsSection";
import { SampleProductCard } from "./components/SampleProducts";
import { ProductSeoSection } from "./components/ProductSeoSection";
import { ProductOptionsDisplaySection } from "./components/ProductOptionsDisplaySection";
import { ProductCmsSection } from "./components/ProductCmsSection";
import { VariantBulkEditor } from "./components/VariantBulkEditor";
import { ProductCardFrameProvider } from "./components/ProductPageCard";
import { SaveQueueProvider, SaveSlot } from "./product/saveQueue";
import { ProductTestSection } from "./components/ProductTestSection";

const STRINGS = {
  en: {
    newTitle: "New product",
    newDescription:
      "Name, description, an image and a price are required. Add more variants, offers and collections after it's created.",
    more: "More settings",
    moreHint: "Optional. Open the one you need.",
    products: "Products",
    product: "Product",
    noActiveVariant: "Add a variant so customers can buy this product.",
    noActiveVariantArchived:
      "This product has no active variant. Once it's restored, add or reactivate a variant so customers can buy it.",
  },
  ar: {
    newTitle: "منتج جديد",
    newDescription:
      "الاسم والوصف وصورة واحدة والسعر مطلوبة. أضف متغيرات وعروضًا ومجموعات أخرى بعد إنشائه.",
    more: "إعدادات إضافية",
    moreHint: "اختيارية. افتح ما تحتاج إليه.",
    products: "المنتجات",
    product: "المنتج",
    noActiveVariant: "أضف متغيرًا حتى يتمكن العملاء من شراء هذا المنتج.",
    noActiveVariantArchived:
      "لا يوجد متغير نشط لهذا المنتج. بعد استعادته، أضف متغيرًا أو فعّل متغيرًا حتى يتمكن العملاء من شرائه.",
  },
} satisfies Messages;

export function ProductEditPage() {
  const t = useT(STRINGS);
  const labels = useCatalogLabels();
  const { productId } = useParams<{ productId: string }>();
  const workspaceId = useWorkspaceId();
  const navigate = useNavigate();
  const isNew = !productId;
  // A menu item is bought through its options: on a food store they stay open beside the product.
  const food = useWorkspace().currentWorkspace?.businessType === "food";

  const product = useAsync(
    () => (productId ? apiClient.getProduct(workspaceId, productId) : Promise.resolve(null)),
    [workspaceId, productId]
  );

  if (isNew) {
    return (
      <div className="max-w-6xl">
        <PageHeader
          title={t.newTitle}
          back={{ to: "/catalog", label: t.products }}
          description={t.newDescription}
        />
        <ProductDetailsForm
          mode="create"
          onCreated={(created) => navigate(`/catalog/${created.id}`)}
        />
      </div>
    );
  }

  const data = product.data;
  const reload = () => product.refresh({ silent: true });
  const hasActiveVariant = (data?.variants ?? []).some((v) => v.status === "active");

  return (
    <SaveQueueProvider>
    <div className="max-w-6xl space-y-6">
      <PageHeader
        title={data?.name ?? t.product}
        titleMeta={formatProductCode(data?.productCode) ?? undefined}
        back={{ to: "/catalog", label: t.products }}
        actions={data && <StatusBadge value={data.status} text={labels.status(data.status)} />}
      />

      {/* A refresh behind a save that fails leaves the page as it is: the other sections may hold unsaved edits. */}
      <DataState loading={product.loading} error={data?.id === productId ? null : product.error} onRetry={() => product.refresh()}>
        {data && (
          // Two columns on a wide screen, as a customer's page: the product and how it sells, and beside it where it is listed and the small switches.
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
            <div className="min-w-0 space-y-6">
              {!hasActiveVariant && (
                <p
                  role="status"
                  className="rounded-[0.5rem] border border-accent/40 bg-accent-soft px-4 py-3 text-sm font-medium text-accent-dark"
                >
                  {data.status === "archived" ? t.noActiveVariantArchived : t.noActiveVariant}
                </p>
              )}
              <SampleProductCard product={data as unknown as CatalogProduct} onChanged={reload} />
              <ProductDetailsForm mode="edit" product={data} onSaved={reload} />
              <ProductImagesSection
                mode="edit"
                productId={data.id}
                media={(data.media ?? []).filter((m) => !isVideoMedia(m))}
                keep={(data.media ?? []).filter(isVideoMedia)}
                onChanged={reload}
              />
              <ProductVideoSection productId={data.id} media={data.media ?? []} onChanged={reload} />
              <VariantsSection
                productId={data.id}
                variants={data.variants ?? []}
                onChanged={reload}
              />
              <VariantBulkEditor productId={data.id} variants={data.variants ?? []} onChanged={reload} />
              <OffersSection
                productId={data.id}
                offers={data.offers ?? []}
                variants={data.variants ?? []}
                onChanged={reload}
              />
              {/* The same product, read with the page fields added. */}
              <ProductOptionsDisplaySection
                product={data as unknown as CatalogProduct}
                variants={data.variants ?? []}
                onChanged={reload}
              />
              {/* What most products never need, each a row that opens in its place. */}
              <Card className="gap-0 overflow-hidden p-0">
                <div className="px-4 pt-4 pb-3 sm:px-5">
                  <h2 className="font-display text-base font-semibold text-ink">{t.more}</h2>
                  <p className="mt-0.5 text-[13px] leading-5 text-ink-soft">{t.moreHint}</p>
                </div>
                <ProductCardFrameProvider frame="fold">
                  {PRODUCT_SPECS_ENABLED && <ProductSpecsSection productId={data.id} />}
                  <ProductPageSettingsSection product={data as unknown as CatalogProduct} onChanged={reload} />
                  <ProductCmsSection product={data as unknown as CatalogProduct} onChanged={reload} />
                  <ProductSeoSection product={data} onChanged={reload} />
                  <CustomFieldsSection productId={data.id} fields={data.customFields ?? []} onChanged={reload} />
                  {!food && <MenuOptionsSection productId={data.id} />}
                  {PRODUCT_QUESTIONS_ENABLED && <ProductQuestionsSection productId={data.id} />}
                  {PREORDERS_ENABLED && <PreorderSection productId={data.id} />}
                  {STOCK_LOCATIONS_ENABLED && (
                    <LocationStockSection
                      productId={data.id}
                      stockKey={(data.variants ?? []).map((v) => `${v.id}:${v.stockOnHand}`).join(",")}
                      order={(data.variants ?? []).map((v) => v.id)}
                    />
                  )}
                  {STOCK_HISTORY_ENABLED && (
                    <StockHistorySection productId={data.id} stockKey={(data.variants ?? []).map((v) => `${v.id}:${v.stockOnHand}:${v.reservedStock}`).join(",")} />
                  )}
                  <ProductTestSection productId={data.id} variants={data.variants ?? []} media={data.media ?? []} onProductChanged={reload} />
                </ProductCardFrameProvider>
              </Card>
            </div>
            <div className="min-w-0 space-y-6">
              <ProductCollectionsSection
                productId={data.id}
                memberships={data.collections ?? []}
                onChanged={reload}
              />
              {food && <MenuOptionsSection productId={data.id} />}
              {/* Store features, each only while its switch is on (lib/features). */}
              {SIZE_CHARTS_ENABLED && <ProductSizeChartNote productId={data.id} collections={data.collections ?? []} />}
              {PURCHASE_LIMITS_ENABLED && <PurchaseLimitsSection productId={data.id} />}
            </div>
          </div>
        )}
        <SaveSlot />
      </DataState>
    </div>
    </SaveQueueProvider>
  );
}
