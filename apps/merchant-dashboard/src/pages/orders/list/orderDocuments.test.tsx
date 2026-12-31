import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openPdf } from "./orderDocuments";

describe("a PDF opened in a new tab", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:invoice");
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  it("opens its tab with the press, before the file is made", async () => {
    const tab = { opener: window, location: { href: "" }, close: vi.fn() };
    const open = vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    let made: (blob: Blob) => void = () => undefined;
    const opening = openPdf(() => new Promise((resolve) => (made = resolve)));

    expect(open).toHaveBeenCalledTimes(1);
    made(new Blob(["pdf"]));
    await opening;
    expect(tab.location.href).toBe("blob:invoice");
    expect(tab.opener).toBeNull();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("closes the tab when there is no file, and says why", async () => {
    const tab = { opener: window, location: { href: "" }, close: vi.fn() };
    vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    await expect(openPdf(() => Promise.reject(new Error("no invoice")))).rejects.toThrow("no invoice");
    expect(tab.close).toHaveBeenCalled();
  });
});
