import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { useLocation } from "react-router-dom";
import type { PageTree, Website, WebsiteDetail, WebsitePage } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { WebsiteEditorPage } from "./WebsiteEditorPage";

vi.mock("@/components/StorefrontPreview", async (original) => ({
  ...(await original<typeof import("@/components/StorefrontPreview")>()),
  StorefrontPreview: () => null,
}));

/** The editor's address names the page it shows, so a link opens that page and a refresh stays on it. */

const tree: PageTree = { version: 1, sections: [] };
const sitePage = (id: string, title: string, path: string) =>
  fake<WebsitePage>({ id, websiteId: "w1", title, path, pageType: path === "/" ? "home" : "custom", seo: {}, draftData: tree, publishedData: tree, isLive: true });

function Address() {
  return <output data-testid="address">{useLocation().search}</output>;
}

function open(search: string) {
  api.getWebsite.mockResolvedValue(
    fake<WebsiteDetail>({
      website: fake<Website>({ id: "w1", name: "Nile Store", status: "published", publishedRevisionId: "rev_1" }),
      pages: [sitePage("p_home", "Home", "/"), sitePage("p_about", "About us", "/about")],
      publishedRevision: null,
    })
  );
  api.request.mockImplementation(() => new Promise(() => undefined));
  return renderWithProviders(
    <>
      <WebsiteEditorPage />
      <Address />
    </>,
    { route: `/website/w1/edit${search}`, path: "/website/:websiteId/edit" }
  );
}

const address = () => screen.getByTestId("address").textContent;

afterEach(() => {
  api.getWebsite.mockReset();
  api.request.mockReset();
});

describe("the editor's address", () => {
  it("opens the page it names, and keeps naming it", async () => {
    open("?page=p_about");
    expect(await screen.findByRole("button", { name: /About us/ })).toBeTruthy();
    expect(address()).toBe("?page=p_about");
  });

  it("opens home when it names no page, or one that is gone", async () => {
    open("?page=p_deleted");
    expect(await screen.findByRole("button", { name: /Home/ })).toBeTruthy();
    await waitFor(() => expect(address()).toBe(""));
  });

  it("opens on «Add a page» once: a refresh does not ask again", async () => {
    open("?new=page");
    expect(await screen.findByRole("dialog", { name: /page/i })).toBeTruthy();
    await waitFor(() => expect(address()).toBe(""));
  });
});
