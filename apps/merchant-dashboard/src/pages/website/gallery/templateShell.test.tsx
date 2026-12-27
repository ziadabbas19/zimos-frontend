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
 * the store's. While a site is live they wait with the new one as its look
 * draft, and go live with its publish: the live store is not touched.
 */

const site = (status: string) => fake<Website>({ id: "w1", name: "Nile Store", status, publishedRevisionId: "rev_1" });
const template = (id: string) => fake<WebsiteTemplateSummary>({ id, name: "Nova", category: null, thumbnailUrl: null, templateVersionId: `v_${id}`, primaryColor: "#112233" });

function open(id: string, themeSettings: Record<string, unknown>, stored: Record<string, unknown>, status = "published") {
  api.getWebsiteTemplate.mockResolvedValue(fake<WebsiteTemplateDetail>({ ...template(id), globalStyles: { primaryColor: "#112233", themeSettings }, pages: [], sections: [] }));
  api.listWorkspaces.mockResolvedValue([fake<ListedWorkspace>({ id: "ws_1", themeSettings: stored })]);
  workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", themeSettings: stored });
  return renderWithProviders(<TemplateSheet template={template(id)} open onOpenChange={vi.fn()} currentSite={site(status)} />, { route: "/website" });
}

const drafts = () =>
  api.request.mock.calls
    .filter(([path]) => String(path).endsWith("/websites/site_1"))
    .map(([, init]) => (init as { body: { lookDraft: { look: { themeSettings: Record<string, unknown> } } } }).body.lookDraft.look.themeSettings);

beforeEach(() => {
  for (const call of [api.request, api.createWebsite, api.updateWorkspace]) call.mockReset();
  api.me.mockResolvedValue(fake({}));
  api.createWebsite.mockResolvedValue(fake({ website: { id: "site_1", name: "Nile Store" }, pages: [] }));
  api.updateWorkspace.mockResolvedValue(fake<Workspace>({ id: "ws_1", themeSettings: {} }));
  api.request.mockResolvedValue({ website: site("draft") } as never);
});

describe("an imported template on a live store", () => {
  it("waits with the new site, and shoppers keep the store they have", async () => {
    const { user } = open("xs_a", { xsLook: "nova", footer: { text: "Nova" } }, { primaryColor: "#e8415b", xsLook: "atlas", footer: { text: "Nile" } });
    await user.click(await screen.findByRole("button", { name: "Use this template" }));
    expect(await screen.findByText(/Shoppers keep seeing your store as it is now until you publish the new site/)).toBeInTheDocument();
    expect(screen.queryByText(/right away/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Start with this template" }));
    await waitFor(() => expect(currentPath()).toMatch(/^\/website\/site_1\/edit/));
    expect(drafts()).toEqual([expect.objectContaining({ xsLook: "nova", footer: { text: "Nova" }, primaryColor: "#112233" })]);
    expect(api.updateWorkspace).not.toHaveBeenCalled();
  });

  it("is taken off the new site alone by one of our own", async () => {
    const { user } = open("own_a", {}, { primaryColor: "#e8415b", xsLook: "nova" });
    await user.click(await screen.findByRole("button", { name: "Use this template" }));
    expect(await screen.findByText("The new site goes back to Zimos's own header and footer.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start with this template" }));
    await waitFor(() => expect(currentPath()).toMatch(/^\/website\/site_1\/edit/));
    expect(drafts()).toEqual([expect.not.objectContaining({ xsLook: "nova" })]);
    expect(api.updateWorkspace).not.toHaveBeenCalled();
  });

  it("says so when the new site could not take it, and still leaves the live store alone", async () => {
    api.request.mockRejectedValue(new Error("offline"));
    const { user } = open("xs_b", { xsLook: "nova" }, {});
    await user.click(await screen.findByRole("button", { name: "Use this template" }));
    await user.click(await screen.findByRole("button", { name: "Start with this template" }));
    expect(await screen.findByText(/did not take the template's header, footer and colours/)).toBeInTheDocument();
    expect(api.updateWorkspace).not.toHaveBeenCalled();
  });
});

describe("an imported template on a store not published yet", () => {
  it("is the store's at once: shoppers see nothing of it", async () => {
    const { user } = open("xs_c", { xsLook: "nova" }, {}, "draft");
    await user.click(await screen.findByRole("button", { name: "Use this template" }));
    expect(await screen.findByText(/takes this template's header, footer and colours\. You can change them/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start with this template" }));
    await waitFor(() => expect(currentPath()).toMatch(/^\/website\/site_1\/edit/));
    expect(drafts()).toEqual([]);
    expect(api.updateWorkspace).toHaveBeenCalledTimes(1);
  });
});
