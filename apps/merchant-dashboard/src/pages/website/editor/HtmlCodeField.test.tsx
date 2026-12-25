import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { api } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { HtmlCodeField } from "./HtmlCodeField";
import { isCodeWaiting, storeWaitingCode } from "./waitingCode";

// The code is saved apart from the page, so what is not stored yet is known to the editor (waitingCode.ts).

const PATH = "/workspaces/ws_1/html-blocks/abcdefgh12";
const sent = () => api.request.mock.calls.filter(([, init]) => init?.method === "PUT").map(([, init]) => (init?.body as { html: string }).html);
let offline = false;
let stored = "";

const show = () => renderWithProviders(<HtmlCodeField blockId="abcdefgh12" onChange={vi.fn()} />);
const html = async () => (await screen.findAllByRole("textbox"))[0];

beforeEach(() => {
  offline = false;
  stored = "<p>one</p>";
  api.request.mockReset();
  api.request.mockImplementation(async (path: string, init?: { method?: string; body?: unknown }) => {
    expect(path).toBe(PATH);
    if (init?.method === "PUT") {
      if (offline) throw new Error("offline");
      stored = (init.body as { html: string }).html;
    }
    return { block: { html: stored, css: "", live: false, updatedAt: "2026-12-20T10:00:00Z" } };
  });
});

describe("the code of an HTML section", () => {
  it("waits from the first key until it is stored, and goes at once when the editor asks", async () => {
    show();
    fireEvent.change(await html(), { target: { value: "<p>two</p>" } });
    expect(isCodeWaiting()).toBe(true);
    await act(async () => expect(await storeWaitingCode()).toBe(true));
    expect(sent()).toEqual(["<p>two</p>"]);
    expect(isCodeWaiting()).toBe(false);
  });

  it("is not lost with a field that closed before it could be stored", async () => {
    offline = true;
    const first = show();
    fireEvent.change(await html(), { target: { value: "<p>two</p>" } });
    first.unmount();
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(await storeWaitingCode()).toBe(false);
    expect(isCodeWaiting()).toBe(true);

    offline = false;
    show();
    // Sent before the block is read again, so the field opens on the newer code.
    expect(await html()).toHaveValue("<p>two</p>");
    expect(isCodeWaiting()).toBe(false);
  });

  it("back to what is stored, nothing waits", async () => {
    show();
    fireEvent.change(await html(), { target: { value: "<p>two</p>" } });
    fireEvent.change(await html(), { target: { value: "<p>one</p>" } });
    expect(isCodeWaiting()).toBe(false);
    expect(sent()).toEqual([]);
  });
});
