import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import type { LiveBlock } from "@store-builder/api-client";
import { COUNTRY_AT, GOVERNORATE_AT } from "@/components/board/globeData";
import { clearOf, project } from "@/components/board/globeView";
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

describe("the globe", () => {
  it("puts what it looks at in the middle, the east to the right and the far side behind", () => {
    const cairo = GOVERNORATE_AT.cairo;
    const middle = project(cairo, { lon: cairo[0], lat: cairo[1] });
    expect(middle.x).toBeCloseTo(0);
    expect(middle.y).toBeCloseTo(0);
    expect(middle.depth).toBeCloseTo(1);
    expect(project(COUNTRY_AT.IN, { lon: 31, lat: 24 }).x).toBeGreaterThan(0.4);
    expect(project([31 + 180, -24], { lon: 31, lat: 24 }).depth).toBeCloseTo(-1);
  });

  it("keeps the larger of two labels that would cover each other", () => {
    const box = { left: 0, right: 50, top: 0, bottom: 20 };
    expect(clearOf({ left: 40, right: 90, top: 10, bottom: 30 }, [box])).toBe(false);
    expect(clearOf({ left: 50, right: 90, top: 10, bottom: 30 }, [box])).toBe(true);
  });

  it("labels a place with its visits and the change since yesterday", () => {
    const places = [
      { country: "EG", governorate: "cairo", visitors: 6, now: 2, orders: 2, before: 4 },
      { country: "SA", governorate: null, visitors: 1, now: 0, orders: 0, before: 0 },
    ];
    renderWithProviders(<LiveWorld live={live({ places })} />);
    const [cairo, saudi] = document.querySelectorAll("[data-slot=globe-label]");
    expect(cairo).toHaveTextContent(/Cairo.*6.*50/);
    expect(saudi).toHaveTextContent(/Saudi Arabia.*1$/);
  });

  it("turns until it is stopped, and stops for a place someone picks", async () => {
    const { user } = renderWithProviders(<LiveWorld live={live()} />);
    await user.click(screen.getByRole("button", { name: "Stop turning" }));
    await user.click(screen.getByRole("button", { name: "Turn the globe" }));
    await user.click(screen.getByRole("button", { name: /Cairo/ }));
    expect(screen.getByRole("button", { name: "Turn the globe" })).toBeInTheDocument();
    // The place asked for is named first, however many are larger.
    await user.click(screen.getByRole("button", { name: /Saudi Arabia/ }));
    expect(document.querySelector("[data-slot=globe-label]")).toHaveTextContent(/Saudi Arabia/);
  });

  it("knows where every governorate is", () => {
    expect(Object.keys(GOVERNORATE_AT).sort()).toEqual([...GOVERNORATE_CODES].sort());
  });
});
