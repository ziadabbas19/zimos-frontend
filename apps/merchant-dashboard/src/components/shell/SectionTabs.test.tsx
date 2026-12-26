import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import type { Workspace } from "@store-builder/api-client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { api, fake, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SYSTEM_ROLE_PERMISSIONS } from "@/test/systemRoles";

vi.mock("@/lib/features", async (importOriginal) => ({ ...(await importOriginal<object>()), FEWER_PRODUCT_TABS_ENABLED: true }));

beforeEach(() => {
  workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role: "owner", permissions: SYSTEM_ROLE_PERMISSIONS.owner });
  workspaceMock.workspaces = [workspaceMock.currentWorkspace];
  // The shell's work counts stay pending: these tests read the tabs, not the badges.
  api.request.mockImplementation((() => new Promise<never>(() => undefined)) as never);
});

function productTabs(): string[] {
  const row = screen.getByRole("navigation", { name: "Products: pages" });
  return within(row).getAllByRole("link").map((tab) => tab.getAttribute("href") ?? "");
}

describe("the products' row with fewer tabs", () => {
  it("leaves digital products, courses and shoppable images out of the row", () => {
    renderWithProviders(<DashboardLayout />, { route: "/catalog" });
    expect(productTabs()).toEqual(["/catalog", "/reviews", "/media"]);
  });

  it("still names the page open, so a store that sells courses is not lost", () => {
    renderWithProviders(<DashboardLayout />, { route: "/courses" });
    expect(productTabs()).toEqual(["/catalog", "/reviews", "/courses", "/media"]);
    expect(within(screen.getByRole("navigation", { name: "Products: pages" })).getByRole("link", { current: "page" })).toHaveAttribute("href", "/courses");
  });
});

describe("the Store editor's row", () => {
  it("has the store's pages and Collections beside the editor, not in the products' row", () => {
    renderWithProviders(<DashboardLayout />, { route: "/catalog/collections" });
    const row = screen.getByRole("navigation", { name: "Store editor: pages" });
    expect(within(row).getAllByRole("link").map((tab) => tab.getAttribute("href")).slice(0, 3)).toEqual(["/website", "/website/pages", "/catalog/collections"]);
    expect(within(row).getByRole("link", { current: "page" })).toHaveAttribute("href", "/catalog/collections");
  });
});

describe("the Settings row", () => {
  it("has Store settings beside Payments, and stays while one of its sections is open", () => {
    renderWithProviders(<DashboardLayout />, { route: "/store-settings/seo" });
    const row = screen.getByRole("navigation", { name: "Settings: pages" });
    expect(within(row).getAllByRole("link").map((tab) => tab.getAttribute("href")).slice(0, 3)).toEqual(["/settings", "/store-settings", "/payments"]);
    expect(within(row).getByRole("link", { current: "page" })).toHaveAttribute("href", "/store-settings");
  });
});
