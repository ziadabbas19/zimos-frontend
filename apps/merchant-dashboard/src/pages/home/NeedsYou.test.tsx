import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { api } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { NeedsYou } from "./NeedsYou";

const counts = vi.hoisted(() => ({ toConfirm: null as number | null, toShip: null, unread: null as number | null, reviews: null }));
vi.mock("@/lib/workCounts", async (original) => ({ ...(await original<typeof import("@/lib/workCounts")>()), useKnownWorkCounts: () => counts }));

const soldOut = (count: number) => api.request.mockImplementation((async () => ({ count, asOf: "" })) as never);

afterEach(() => Object.assign(counts, { toConfirm: null, unread: null }));

describe("NeedsYou", () => {
  it("takes no room while nothing waits", async () => {
    soldOut(0);
    renderWithProviders(<NeedsYou />);
    await waitFor(() => expect(api.request).toHaveBeenCalled());
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("names each thing that waits, and opens its list", async () => {
    Object.assign(counts, { toConfirm: 1, unread: 0 });
    soldOut(3);
    renderWithProviders(<NeedsYou />);
    expect(await screen.findByRole("link", { name: /3\s*products out of stock/ })).toHaveAttribute("href", "/catalog?tab=active&stock=out");
    expect(screen.getByRole("link", { name: /1\s*order to confirm/ })).toHaveAttribute("href", "/confirmation-queue");
    expect(screen.queryByText(/unread/)).not.toBeInTheDocument();
  });

  it("speaks Arabic with the count's own form", async () => {
    Object.assign(counts, { toConfirm: 4 });
    soldOut(2);
    renderWithProviders(<NeedsYou />, { locale: "ar" });
    expect(await screen.findByText(/منتجان نفد مخزونهما/)).toBeInTheDocument();
    expect(screen.getByText(/طلبات بانتظار التأكيد/)).toBeInTheDocument();
  });
});
