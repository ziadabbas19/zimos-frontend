import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import type { LiveBlock } from "@store-builder/api-client";
import { COUNTRY_AT, GOVERNORATE_AT, landDots, type LonLat } from "@/components/board/globeData";
import { renderWithProviders } from "@/test/renderWithProviders";
import { LiveWorld } from "./LiveWorld";
import { GOVERNORATE_CODES } from "./visitors/visitorsStrings";

const live = (part: Partial<LiveBlock> = {}): LiveBlock => ({
  currency: "EGP",
  today: { visitors: 9, orders: 2, sales: 90000 },
  checkingOut: [],
  purchases: [],
  places: [
    { country: "EG", governorate: "cairo", visitors: 6, now: 2, orders: 2 },
    { country: "EG", governorate: null, visitors: 2, now: 0, orders: 0 },
    { country: "SA", governorate: null, visitors: 1, now: 0, orders: 0 },
  ],
  steps: { carts: 3, checkouts: 2, purchases: 1 },
  customers: { new: 1, returning: 3 },
  products: [{ id: "p1", name: "Linen shirt", units: 2, sales: 90000 }],
  ...part,
});

describe("the live map", () => {
  it("lists every place the globe lights, and finds one in either language", async () => {
    const { user } = renderWithProviders(<LiveWorld live={live()} />, { locale: "ar" });
    expect(screen.getByRole("img", { name: /الكرة الأرضية/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /القاهرة/ })).toHaveTextContent("موجودون الآن");
    expect(screen.getByRole("button", { name: /مصر، مكان غير محدد/ })).toBeInTheDocument();
    await user.type(screen.getByRole("searchbox"), "saudi");
    expect(screen.getAllByRole("button", { name: /زيارة/ })).toHaveLength(1);
    const saudi = screen.getByRole("button", { name: /السعودية/ });
    await user.click(saudi);
    expect(saudi).toHaveAttribute("aria-pressed", "true");
  });

  it("shows how far visits got, who bought today and what", () => {
    renderWithProviders(<LiveWorld live={live()} />);
    expect(screen.getByText("Have a cart").closest("div")).toHaveTextContent("3");
    expect(screen.getByText("Returning").closest("div")).toHaveTextContent("75");
    expect(within(screen.getByText("Today's sales by product").parentElement!).getByRole("link", { name: /Linen shirt/ })).toHaveAttribute("href", "/catalog/p1");
  });

  it("draws only what the server sent", () => {
    renderWithProviders(<LiveWorld live={live({ places: undefined, steps: undefined, customers: undefined, products: undefined })} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});

describe("the globe's land", () => {
  const near = ([lon, lat]: LonLat) => landDots(2).some(([x, y]) => Math.abs(x - lon) < 3 && Math.abs(y - lat) < 2.1);
  it("has land where there is land and sea where there is sea", () => {
    for (const code of ["EG", "SA", "US", "BR", "FR", "IN", "AU", "ZA", "JP", "GB"]) expect([code, near(COUNTRY_AT[code])]).toEqual([code, true]);
    for (const sea of [[-35, 30], [-140, 10], [75, -25], [51, 41]] as LonLat[]) expect([sea, landDots(2).some(([x, y]) => Math.hypot(x - sea[0], y - sea[1]) < 1.5)]).toEqual([sea, false]);
  });

  it("knows where every governorate is", () => {
    expect(Object.keys(GOVERNORATE_AT).sort()).toEqual([...GOVERNORATE_CODES].sort());
  });
});
