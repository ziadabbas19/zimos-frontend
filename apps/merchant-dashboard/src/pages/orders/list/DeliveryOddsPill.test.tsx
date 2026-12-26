import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import type { DeliveryOdds } from "@store-builder/api-client";
import { renderWithProviders } from "@/test/renderWithProviders";
import { DeliveryOddsPill } from "./DeliveryOddsPill";

const odds = (over: Partial<DeliveryOdds> = {}): DeliveryOdds => ({
  pct: 82,
  level: "high",
  isNew: false,
  ok: 4,
  returned: 1,
  cancelled: 0,
  closed: 5,
  areaPct: 74,
  ...over,
});

describe("DeliveryOddsPill", () => {
  it("says the percentage and its word, and what it is made of on hover", () => {
    renderWithProviders(<DeliveryOddsPill odds={odds()} />);
    const pill = screen.getByText("82%").closest("[data-level]") as HTMLElement;
    expect(pill.dataset.level).toBe("high");
    expect(pill).toHaveTextContent("High");
    expect(pill.title).toMatch(/not counted/);
  });

  it("names a phone with no closed order a new customer, and keeps quiet in colour on a closed order", () => {
    renderWithProviders(<DeliveryOddsPill odds={odds({ isNew: true, pct: 60, level: "mid", ok: 0, returned: 0, closed: 0 })} muted />);
    const pill = screen.getByText("60%").closest("[data-level]") as HTMLElement;
    expect(pill).toHaveTextContent("New customer");
    expect(pill.className).toContain("text-ink-soft");
  });
});

describe("the record behind the percentage", () => {
  it("is said on hover, only what happened, and nothing for a new customer", () => {
    const { unmount } = renderWithProviders(<DeliveryOddsPill odds={odds()} />);
    expect(screen.getByTitle(/^Received 4 · Returned 1\. Delivery chance/)).toBeInTheDocument();
    unmount();
    renderWithProviders(<DeliveryOddsPill odds={odds({ isNew: true })} />);
    expect(screen.queryByTitle(/Received/)).toBeNull();
  });
});
