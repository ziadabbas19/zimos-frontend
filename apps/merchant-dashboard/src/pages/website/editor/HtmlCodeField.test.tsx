import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { ApiError } from "@store-builder/api-client";
import { api } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { HtmlCodeField } from "./HtmlCodeField";
import { isCodeClashed, isCodeWaiting, onCodeSaved, storeWaitingCode } from "./waitingCode";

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
      const { html: next, version } = init.body as { html: string; version?: string };
      if (version && version !== `v:${stored}`) throw new ApiError("changed", 409, "HTML_BLOCK_CHANGED");
      stored = next;
    }
    return { block: { html: stored, css: "", live: false, updatedAt: "2026-12-20T10:00:00Z", version: `v:${stored}` } };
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

  it("stored after its field closed, tells the page by its block, not through the closed field", async () => {
    const onChange = vi.fn();
    const told = vi.fn();
    const stop = onCodeSaved(told);
    const field = renderWithProviders(<HtmlCodeField blockId="abcdefgh12" onChange={onChange} />);
    fireEvent.change(await html(), { target: { value: "<p>two</p>" } });
    field.unmount();
    await waitFor(() => expect(told).toHaveBeenCalledWith("abcdefgh12", "2026-12-20T10:00:00Z"));
    expect(onChange).not.toHaveBeenCalled();
    stop();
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

  it("is not sent over a newer one: the merchant keeps theirs, or takes the newer", async () => {
    show();
    fireEvent.change(await html(), { target: { value: "<p>mine</p>" } });
    stored = "<p>other tab</p>";
    await act(async () => expect(await storeWaitingCode()).toBe(false));
    expect(await screen.findByText(/changed somewhere else/)).toBeInTheDocument();
    expect(isCodeClashed()).toBe(true);
    // Typing on sends nothing until it is chosen.
    fireEvent.change(await html(), { target: { value: "<p>mine 2</p>" } });
    await act(async () => expect(await storeWaitingCode()).toBe(false));
    expect(sent()).toEqual(["<p>mine</p>"]);
    fireEvent.click(screen.getByRole("button", { name: "Keep mine" }));
    await waitFor(() => expect(stored).toBe("<p>mine 2</p>"));
    await waitFor(() => expect(isCodeWaiting()).toBe(false));
    expect(isCodeClashed()).toBe(false);

    fireEvent.change(await html(), { target: { value: "<p>mine 3</p>" } });
    stored = "<p>other again</p>";
    await act(async () => expect(await storeWaitingCode()).toBe(false));
    fireEvent.click(await screen.findByRole("button", { name: "Show the newer one" }));
    await waitFor(async () => expect(await html()).toHaveValue("<p>other again</p>"));
    expect(isCodeWaiting()).toBe(false);
    expect(stored).toBe("<p>other again</p>");
  });

  it("refused after its field closed, it is there to choose when the field opens again", async () => {
    const first = show();
    fireEvent.change(await html(), { target: { value: "<p>mine</p>" } });
    stored = "<p>other tab</p>";
    first.unmount();
    await waitFor(() => expect(isCodeClashed()).toBe(true));
    show();
    expect(await html()).toHaveValue("<p>mine</p>");
    fireEvent.click(await screen.findByRole("button", { name: "Keep mine" }));
    await waitFor(() => expect(stored).toBe("<p>mine</p>"));
    await waitFor(() => expect(isCodeWaiting()).toBe(false));
  });

  it("back to what is stored, nothing waits", async () => {
    show();
    fireEvent.change(await html(), { target: { value: "<p>two</p>" } });
    fireEvent.change(await html(), { target: { value: "<p>one</p>" } });
    expect(isCodeWaiting()).toBe(false);
    expect(sent()).toEqual([]);
  });
});
