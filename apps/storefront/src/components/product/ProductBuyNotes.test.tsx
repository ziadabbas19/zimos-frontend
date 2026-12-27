import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { StoreContextProvider } from "@/lib/StoreContext";
import { ProductBuyNotes } from "./ProductBuyNotes";

afterEach(cleanup);

function notes({ on = true, days = { min: 2, max: 4 } as { min: number; max: number; workingDays?: boolean } | null, preorder = null as never, locale = "en" as "en" | "ar" } = {}) {
  const store = { workspaceId: "ws1", id: "ws1", slug: "shop", name: "Shop", currency: "EGP", deliveryDays: on, delivery: { days } } as never;
  return render(
    <StoreContextProvider locale={locale} store={store}>
      <ProductBuyNotes product={{}} preorder={preorder} />
    </StoreContextProvider>
  );
}

describe("the delivery days under a product's price", () => {
  it("are the ones on the store's shipping rates, once the merchant asked for them", () => {
    notes();
    expect(screen.getByText("Delivered in 2 to 4 days")).toBeTruthy();
  });

  it("are read out in Arabic with the right count", () => {
    notes({ locale: "ar", days: { min: 2, max: 2 } });
    expect(screen.getByText("التوصيل خلال يومين")).toBeTruthy();
  });

  it("say working days when the rates count those", () => {
    notes({ days: { min: 3, max: 7, workingDays: true } });
    expect(screen.getByText("Delivered in 3 to 7 working days")).toBeTruthy();
    cleanup();
    notes({ locale: "ar", days: { min: 3, max: 7, workingDays: true } });
    expect(screen.getByText("التوصيل خلال ٣ إلى ٧ أيام عمل")).toBeTruthy();
    cleanup();
    notes({ locale: "ar", days: { min: 1, max: 1, workingDays: true } });
    expect(screen.getByText("التوصيل خلال يوم عمل واحد")).toBeTruthy();
  });

  it("are left out while off, with none written, and for a pre-order", () => {
    notes({ on: false });
    notes({ days: null });
    notes({ preorder: { shipsAt: null, message: null } as never });
    expect(screen.queryByText(/^Delivered/)).toBeNull();
  });
});
