import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SetupGuideCard } from "./SetupGuideCard";

const guide = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@store-builder/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@store-builder/api-client")>()),
  dashboardSetupGuide: guide.get,
}));

describe("the setup guide on Home", () => {
  it("shows what is done as a line of ticks, and the open steps with the required ones first", async () => {
    guide.get.mockResolvedValue({
      done: false,
      completed: 2,
      total: 4,
      percent: 50,
      steps: [
        { key: "product", done: true, optional: false },
        { key: "website", done: true, optional: false },
        { key: "pixel", done: false, optional: true },
        { key: "shipping", done: false, optional: false },
      ],
    });
    renderWithProviders(<SetupGuideCard />);

    const done = await screen.findByRole("list", { name: "Done" });
    expect(done.querySelectorAll("li")).toHaveLength(2);
    expect(done).toHaveTextContent("Add your first product");

    const open = screen.getAllByRole("list")[1];
    const titles = [...open.querySelectorAll("li")].map((li) => li.textContent ?? "");
    expect(titles[0]).toContain("Set up shipping");
    expect(titles[1]).toContain("Add an ad pixel");
    // Only the open steps carry their hint.
    expect(screen.queryByText("A name, a few words, a price and a photo are enough to start.")).toBeNull();
  });
});
