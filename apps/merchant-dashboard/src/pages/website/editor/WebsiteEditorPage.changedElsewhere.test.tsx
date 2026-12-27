import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import { ApiError, type PageTree, type Website, type WebsiteDetail, type WebsitePage } from "@store-builder/api-client";
import { api, fake, type ListedWorkspace } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { BLOCK_PRESETS, createSection, normalizeTree } from "./blocks";
import { WebsiteEditorPage } from "./WebsiteEditorPage";

vi.mock("@/components/StorefrontPreview", async (original) => ({
  ...(await original<typeof import("@/components/StorefrontPreview")>()),
  StorefrontPreview: () => null,
}));

/** One page open here and changed in another tab: neither is written over the other until the merchant says so. */

const sections = (count: number): PageTree => ({ version: 1, sections: Array.from({ length: count }, () => createSection(BLOCK_PRESETS[0], "en")) });
const site = fake<Website>({ id: "w1", name: "Nile Store", status: "published", publishedRevisionId: "rev_3" });

/** The server: one stored draft, its version counted up with every save. */
let stored: PageTree;
let version: number;
const pageNow = () =>
  fake<WebsitePage>({ id: "p_home", websiteId: "w1", title: "Home", path: "/", pageType: "home", seo: {}, draftData: stored, draftVersion: `v${version}`, publishedData: sections(1), isLive: true });
const count = () => normalizeTree(stored).sections.length;
function otherTabSaves(tree: PageTree) {
  stored = tree;
  version += 1;
}

const renderEditor = () => renderWithProviders(<WebsiteEditorPage />, { route: "/website/w1/edit", path: "/website/:websiteId/edit" });
const says = (words: string | RegExp) => screen.findByText(words, undefined, { timeout: 4000 });
const NOTICE = /^This page was changed somewhere else/;

async function addBlock(user: ReturnType<typeof renderEditor>["user"]) {
  await user.click((await screen.findAllByRole("button", { name: /^Add (a )?section$/ }))[0]);
  const library = await screen.findByRole("dialog", { name: "Add a section" });
  await user.click((await within(library).findAllByTitle(/^Add /))[0]);
}

beforeEach(() => {
  stored = sections(1);
  version = 1;
  api.getWebsite.mockImplementation(async () => fake<WebsiteDetail>({ website: site, pages: [pageNow()], publishedRevision: { id: "rev_3", revisionNumber: 3 } }));
  api.updateWebsitePage.mockImplementation(async (_ws: string, _site: string, _page: string, body: { draftData?: PageTree; draftVersion?: string }) => {
    if (body.draftVersion && body.draftVersion !== `v${version}`) throw new ApiError("changed", 409, "PAGE_CHANGED");
    if (body.draftData) otherTabSaves(body.draftData);
    return pageNow();
  });
  api.request.mockImplementation(() => new Promise(() => undefined));
});

afterEach(() => {
  api.getWebsite.mockReset();
  api.updateWebsitePage.mockReset();
  api.publishWebsite.mockReset();
  api.request.mockReset();
});

describe("a page changed in another tab", () => {
  it("each save names the draft it was made over, and one after another goes in", async () => {
    const { user } = renderEditor();
    await says("All saved");
    await addBlock(user);
    await waitFor(() => expect(count()).toBe(2), { timeout: 4000 });
    await says("Saved just now");
    await addBlock(user);
    await waitFor(() => expect(count()).toBe(3), { timeout: 4000 });
    expect(api.updateWebsitePage.mock.calls.map((call) => (call[3] as { draftVersion?: string }).draftVersion)).toEqual(["v1", "v2"]);
    expect(screen.queryByText(NOTICE)).toBeNull();
  });

  it("keeps both, publishes nothing, and puts mine over it only when asked", async () => {
    const { user } = renderEditor();
    await says("All saved");
    otherTabSaves(sections(4));
    await addBlock(user);
    await says(NOTICE);
    expect(count()).toBe(4);

    await user.click(screen.getByRole("button", { name: "Publish" }));
    const sheet = await screen.findByRole("dialog", { name: "Publish your site" });
    await user.click(await within(sheet).findByRole("button", { name: "Publish now" }));
    expect(await within(sheet).findByText(/choose which version to keep/)).toBeTruthy();
    expect(api.publishWebsite).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    // Refused once: nothing is sent again behind the merchant's back.
    expect(api.updateWebsitePage).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Keep mine" }));
    await waitFor(() => expect(count()).toBe(2));
    await waitFor(() => expect(screen.queryByText(NOTICE)).toBeNull());
  });

  it("shows the newer one, and Undo brings mine back", async () => {
    const { user } = renderEditor();
    await says("All saved");
    otherTabSaves(sections(4));
    await addBlock(user);
    await says(NOTICE);
    await user.click(screen.getByRole("button", { name: "Show the newer version" }));
    await waitFor(() => expect(screen.queryByText(NOTICE)).toBeNull());
    expect(count()).toBe(4);
    expect(api.updateWebsitePage).toHaveBeenCalledTimes(1);
    await user.click(screen.getAllByRole("button", { name: /^Undo/ })[0]);
    await waitFor(() => expect(count()).toBe(2), { timeout: 4000 });
  });

  it("coming back with nothing unsaved takes the newer one, so the next edit is made on it", async () => {
    const { user } = renderEditor();
    await says("All saved");
    otherTabSaves(sections(4));
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(api.getWebsite).toHaveBeenCalledTimes(2));
    await addBlock(user);
    await waitFor(() => expect(count()).toBe(5), { timeout: 4000 });
    expect(screen.queryByText(NOTICE)).toBeNull();
  });
});

describe("a store look changed in another tab", () => {
  const draftWith = (logo: string) => ({ look: { logoUrl: logo, themeSettings: {} }, base: { logoUrl: null, themeSettings: {} } });
  type Sent = { lookDraft: ReturnType<typeof draftWith> | null; lookDraftVersion?: string };

  it("is not emptied by an undo here: the merchant is asked, and mine goes in when they say so", async () => {
    // What the server holds, and what this editor opened on.
    let look: Sent["lookDraft"] = draftWith("https://cdn.test/a.png");
    let at = 1;
    const now = () => fake<Website>({ ...site, lookDraft: look, lookDraftVersion: `l${at}` });
    const sent: Sent[] = [];
    api.listWorkspaces.mockResolvedValue([fake<ListedWorkspace>({ id: "ws_1", themeSettings: {} })]);
    api.getWebsite.mockImplementation(async () => fake<WebsiteDetail>({ website: now(), pages: [pageNow()], publishedRevision: { id: "rev_3", revisionNumber: 3 } }));
    api.request.mockImplementation(async (path: string, options?: { method?: string; body?: unknown }) => {
      if (path !== "/workspaces/ws_1/websites/w1" || options?.method !== "PATCH") return new Promise(() => undefined);
      const body = options.body as Sent;
      sent.push(body);
      if (body.lookDraftVersion && body.lookDraftVersion !== `l${at}`) throw new ApiError("changed", 409, "LOOK_DRAFT_CHANGED");
      look = body.lookDraft;
      at += 1;
      return { website: now() };
    });

    const { user } = renderEditor();
    await says("All saved");
    look = draftWith("https://cdn.test/b.png");
    at += 1;
    await user.click(screen.getByRole("button", { name: "Look" }));
    await user.click(await screen.findByRole("button", { name: "Undo them" }));
    // One press would put away every colour and word changed since the last publish: it asks first.
    expect(sent).toHaveLength(0);
    await user.click(within(await screen.findByRole("dialog", { name: "Go back to the live look?" })).getByRole("button", { name: "Back to the live look" }));
    await says(/^The store look was changed somewhere else/);
    expect(sent.map((body) => body.lookDraftVersion)).toEqual(["l1"]);
    expect(look?.look.logoUrl).toBe("https://cdn.test/b.png");

    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "Keep mine" }));
    await waitFor(() => expect(look).toBeNull());
    expect(sent).toHaveLength(2);
    await waitFor(() => expect(screen.queryByText(/^The store look was changed somewhere else/)).toBeNull());
  });
});
