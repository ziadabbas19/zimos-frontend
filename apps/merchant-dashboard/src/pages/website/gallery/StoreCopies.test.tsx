import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { Website, WebsiteDetail } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { invalidateCached } from "@/lib/useCachedAsync";
import { StoreCopies } from "./StoreCopies";

// The store's kept copies beside it (backend siteCopies.js): saved by name, opened on their own, published in the store's place.

const site = (id: string, over: Partial<Website> = {}) =>
  fake<Website>({ id, name: "Nile Store", copyName: null, status: "draft", publishedRevisionId: null, updatedAt: "2026-12-20T10:00:00Z", ...over });
const live = site("w1", { status: "published", publishedRevisionId: "rev" });
const onChanged = vi.fn(async () => undefined);
const show = (copies: Website[]) => renderWithProviders(<StoreCopies current={live} copies={copies} onChanged={onChanged} />, { route: "/website" });

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    }
  );
  invalidateCached("website:");
  onChanged.mockClear();
  api.getWebsite.mockImplementation(async (_ws, id) => fake<WebsiteDetail>({ website: site(id), pages: [], publishedRevision: null }));
  api.request.mockResolvedValue({ website: site("new") } as never);
});

afterEach(() => {
  vi.unstubAllGlobals();
  api.request.mockReset();
});

describe("the store's kept copies", () => {
  it("draws their pictures together, not in turns", async () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        readonly callback: IntersectionObserverCallback;
        constructor(callback: IntersectionObserverCallback) {
          this.callback = callback;
        }
        observe(target: Element) {
          this.callback([{ target, isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
        }
        disconnect() {}
      }
    );
    const submit = vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(() => undefined);
    api.me.mockResolvedValue(fake({}));
    const home = { version: 1, sections: [{ id: "s", type: "section", rows: [] }] };
    api.getWebsite.mockImplementation(async (_ws, id) =>
      fake<WebsiteDetail>({ website: site(id), pages: [fake({ id: `${id}-home`, title: "Home", path: "/", pageType: "home", draftData: home, publishedData: null })], publishedRevision: null })
    );
    show([site("a"), site("b"), site("c")]);
    // No frame ever finishes loading here: in turns, the third would wait for good.
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(3));
    submit.mockRestore();
  });

  it("with none yet, says what one is for and saves the store as it is, under the name given", async () => {
    const { user } = show([]);
    expect(screen.getByText(/Save one before a big change/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save a copy" }));
    const name = screen.getByRole("textbox", { name: /Copy name/ });
    expect((name as HTMLInputElement).value).toMatch(/^Copy of /);
    await user.clear(name);
    await user.type(name, "Eid look");
    await user.click(screen.getByRole("button", { name: "Save the copy" }));
    await waitFor(() => expect(api.request).toHaveBeenCalledWith("/workspaces/ws_1/websites/w1/copies", { method: "POST", body: { name: "Eid look" } }));
    expect(onChanged).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("lists the last saved first, each with its editor, and three until the rest are asked for", async () => {
    const copies = ["a", "b", "c", "d"].map((id, i) => site(id, { copyName: `Copy ${id}`, updatedAt: `2026-12-0${i + 1}T10:00:00Z` }));
    const { user } = show(copies);
    const names = () => screen.getAllByRole("button", { name: /^Edit / }).map((a) => a.getAttribute("aria-label"));
    expect(names()).toEqual(["Edit Copy d", "Edit Copy c", "Edit Copy b"]);
    expect(screen.getByRole("button", { name: "Edit Copy d" })).toHaveAttribute("href", "/website/d/edit");
    await user.click(screen.getByRole("button", { name: "Show all (4)" }));
    expect(names()).toHaveLength(4);
  });

  it("publishes a copy only after saying what it replaces", async () => {
    api.publishWebsite.mockResolvedValue(fake({}));
    const { user } = show([site("eid", { copyName: "Eid look" })]);
    await user.click(screen.getByRole("button", { name: "Publish Eid look" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Your current store is kept here with the copies");
    expect(dialog).not.toHaveTextContent("It was live before");
    expect(api.publishWebsite).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "Put it live" }));
    await waitFor(() => expect(api.publishWebsite).toHaveBeenCalledWith("ws_1", "eid"));
    expect(onChanged).toHaveBeenCalled();
  });

  it("says a copy that was live before goes live as it is now, and where what shoppers saw is", async () => {
    const { user } = show([site("eid", { copyName: "Eid look", publishedRevisionId: "rev_1" })]);
    await user.click(screen.getByRole("button", { name: "Publish Eid look" }));
    expect(screen.getByRole("dialog")).toHaveTextContent(/It was live before.*Published versions/);
  });

  it("keeps the dialog open with the reason when the store has reached its limit", async () => {
    const { ApiError } = await import("@store-builder/api-client");
    api.request.mockRejectedValue(new ApiError("x", 409, "STORE_COPIES_LIMIT"));
    const { user } = show([]);
    await user.click(screen.getByRole("button", { name: "Save a copy" }));
    await user.click(screen.getByRole("button", { name: "Save the copy" }));
    expect(await screen.findByText(/You have reached the most copies/)).toBeInTheDocument();
    api.request.mockRejectedValue(new ApiError("x", 409, "HTML_BLOCKS_LIMIT"));
    await user.click(screen.getByRole("button", { name: "Save the copy" }));
    expect(await screen.findByText(/the most HTML blocks/)).toBeInTheDocument();
    expect(onChanged).not.toHaveBeenCalled();
  });
});
