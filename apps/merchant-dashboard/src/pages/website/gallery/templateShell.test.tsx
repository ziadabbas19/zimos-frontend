import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { Website, WebsiteTemplateDetail, WebsiteTemplateSummary, Workspace } from "@store-builder/api-client";
import { api, fake, workspaceMock, type ListedWorkspace } from "@/test/mocks";
import { currentPath, renderWithProviders } from "@/test/renderWithProviders";
import { TemplateSheet } from "./TemplateSheet";

vi.mock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), STORE_COPIES_ENABLED: true }));
vi.mock("./DevicePreview", () => ({ DevicePreview: () => null }));

/**
 * An imported template ("xs" look) is its header and footer too, and those are
 * the store's: they are on the live store before the new pages are published.
 * The sheet says so, and the store as it was is kept as a copy first.
 */

const site = (status: string) => fake<Website>({ id: "w1", name: "Nile Store", status, publishedRevisionId: "rev_1" });
const template = (id: string) => fake<WebsiteTemplateSummary>({ id, name: "Nova", category: null, thumbnailUrl: null, templateVersionId: `v_${id}`, primaryColor: "#112233" });

function open(id: string, themeSettings: Record<string, unknown>, stored: Record<string, unknown>, status = "published") {
  api.getWebsiteTemplate.mockResolvedValue(fake<WebsiteTemplateDetail>({ ...template(id), globalStyles: { primaryColor: "#112233", themeSettings }, pages: [], sections: [] }));
  api.listWorkspaces.mockResolvedValue([fake<ListedWorkspace>({ id: "ws_1", themeSettings: stored })]);
  workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", themeSettings: stored });
  return renderWithProviders(<TemplateSheet template={template(id)} open onOpenChange={vi.fn()} currentSite={site(status)} />, { route: "/website" });
}

const copies = () => api.request.mock.calls.filter(([path]) => String(path).endsWith("/copies"));

beforeEach(() => {
  for (const call of [api.request, api.createWebsite, api.updateWorkspace]) call.mockReset();
  api.me.mockResolvedValue(fake({}));
  api.createWebsite.mockResolvedValue(fake({ website: { id: "site_1", name: "Nile Store" }, pages: [] }));
  api.updateWorkspace.mockResolvedValue(fake<Workspace>({ id: "ws_1", themeSettings: {} }));
  api.request.mockResolvedValue({ website: site("draft") } as never);
});

describe("an imported template on a live store", () => {
  it("is said to change it at once, and the store is kept as a copy before anything changes", async () => {
    const { user } = open("xs_a", { xsLook: "nova" }, { primaryColor: "#e8415b" });
    await user.click(await screen.findByRole("button", { name: "Use this template" }));
    expect(await screen.findByText(/takes this template's header, footer and colours right away.*saved with your copies first/)).toBeInTheDocument();
    expect(screen.queryByText("Your store's colours and theme stay as they are.")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Start with this template" }));
    await waitFor(() => expect(currentPath()).toMatch(/^\/website\/site_1\/edit/));
    expect(copies()).toEqual([["/workspaces/ws_1/websites/w1/copies", { method: "POST", body: { name: "Before Nova" } }]]);
    expect(api.request.mock.invocationCallOrder[0]).toBeLessThan(api.updateWorkspace.mock.invocationCallOrder[0]);
  });

  it("changes nothing when the copy could not be saved", async () => {
    const { ApiError } = await import("@store-builder/api-client");
    api.request.mockRejectedValue(new ApiError("x", 409, "STORE_COPIES_LIMIT"));
    const { user } = open("xs_b", { xsLook: "nova" }, {});
    await user.click(await screen.findByRole("button", { name: "Use this template" }));
    await user.click(await screen.findByRole("button", { name: "Start with this template" }));
    expect(await screen.findByText(/You have reached the most copies/)).toBeInTheDocument();
    expect(api.createWebsite).not.toHaveBeenCalled();
    expect(api.updateWorkspace).not.toHaveBeenCalled();
  });

  it("is warned of when one of our own takes its header and footer off, too", async () => {
    const { user } = open("own_a", {}, { primaryColor: "#e8415b", xsLook: "nova" });
    await user.click(await screen.findByRole("button", { name: "Use this template" }));
    expect(await screen.findByText(/goes back to Zimos's own header and footer right away/)).toBeInTheDocument();
  });
});

describe("an imported template on a store not published yet", () => {
  it("makes no copy: shoppers see nothing of it", async () => {
    const { user } = open("xs_c", { xsLook: "nova" }, {}, "draft");
    await user.click(await screen.findByRole("button", { name: "Use this template" }));
    expect(await screen.findByText(/takes this template's header, footer and colours\. You can change them/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start with this template" }));
    await waitFor(() => expect(currentPath()).toMatch(/^\/website\/site_1\/edit/));
    expect(copies()).toEqual([]);
  });
});
