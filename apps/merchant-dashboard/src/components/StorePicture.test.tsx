import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import type { PageTree } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { STOREFRONT_URL } from "@/lib/storefrontUrl";
import { stillMark, type StoreStill } from "@/lib/storeStills";
import { StorePicture } from "./StorePicture";

const shelf = vi.hoisted(() => ({ readStill: vi.fn(), keepStill: vi.fn() }));
vi.mock("@/lib/storeStills", async (original) => ({ ...(await original<typeof import("@/lib/storeStills")>()), ...shelf }));

// The merchant's own store on the website page: last visit's picture at once, and the store itself over it when it has changed.

const home = fake<PageTree>({ version: 1, sections: [{ id: "s", type: "section", rows: [] }] });
const MADE_FROM = ["Khatab"];
const still = (over: Partial<StoreStill> = {}): StoreStill => ({ html: "<p>Khatab</p>", madeFrom: stillMark(home, MADE_FROM, null, "ar"), takenAt: Date.now(), ...over });
const submit = vi.fn();
const picture = (asked: PageTree | null | undefined) => (
  <StorePicture workspaceId="ws_1" picture="site:1" home={asked} madeFrom={MADE_FROM} locale="ar" title="Khatab" sketch={<p>sketch</p>} />
);
const kept = () => document.querySelector("[data-slot=store-still] iframe");
const live = () => document.querySelector<HTMLIFrameElement>("iframe[name]");

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", undefined);
  vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(submit);
  api.me.mockResolvedValue(fake({}));
  submit.mockReset();
  shelf.keepStill.mockReset();
  shelf.readStill.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

describe("the merchant's store on the website page", () => {
  it("opens on the last visit's picture before the store's pages have come, and draws nothing again while it is fresh", async () => {
    shelf.readStill.mockResolvedValue(still());
    const { rerender } = renderWithProviders(picture(undefined));
    await waitFor(() => expect(kept()).toHaveAttribute("srcdoc", "<p>Khatab</p>"));
    // Looked at only: nothing in it runs.
    expect(kept()!.getAttribute("sandbox")).toBe("allow-same-origin");
    rerender(picture(home));
    expect(live()).toBeNull();
    expect(submit).not.toHaveBeenCalled();
  });

  it.each([
    ["changed since", { madeFrom: "another" }],
    ["was drawn long ago", { takenAt: Date.now() - 60 * 60_000 }],
  ])("draws the store again behind it when it %s, and keeps the new picture", async (_why, over) => {
    shelf.readStill.mockResolvedValue(still(over));
    renderWithProviders(picture(home));
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
    expect(kept()).not.toBeNull();
    expect(live()).toHaveClass("opacity-0");
    const say = (data: unknown, origin = new URL(STOREFRONT_URL).origin) =>
      act(() => void fireEvent(window, new MessageEvent("message", { data, origin, source: live()!.contentWindow })));
    say({ type: "zimos:still", html: "<p>forged</p>" }, "https://evil.example");
    expect(shelf.keepStill).not.toHaveBeenCalled();
    say({ type: "zimos:painted" });
    expect(live()).toHaveClass("opacity-100");
    say({ type: "zimos:still", html: "<p>New</p>" });
    expect(shelf.keepStill).toHaveBeenCalledWith("ws_1:site:1", "<p>New</p>", stillMark(home, MADE_FROM, null, "ar"));
  });

  it("shows the drawing of its theme when there is no picture yet, or no page to draw", async () => {
    shelf.readStill.mockResolvedValue(still());
    renderWithProviders(picture(null));
    expect(await screen.findByText("sketch")).toBeInTheDocument();
    expect(kept()).toBeNull();
  });
});
