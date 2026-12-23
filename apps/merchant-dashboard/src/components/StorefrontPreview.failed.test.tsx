import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PageTree } from "@store-builder/api-client";
import { renderWithProviders } from "@/test/renderWithProviders";
import { apiClient } from "@/lib/apiClient";
import { StorefrontPreview } from "./StorefrontPreview";

const labels = {
  title: "Preview", hint: "", refresh: "Refresh", desktop: "Desktop", tablet: "Tablet", mobile: "Mobile",
  close: "Close", frameTitle: "Store", lightMode: "Light", darkMode: "Dark", xray: "Outline",
};

describe("a preview that never opens", () => {
  let submit: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(apiClient.me).mockResolvedValue({} as never);
    submit = vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("says so instead of staying a white page, and tries again when asked", async () => {
    renderWithProviders(
      <StorefrontPreview workspaceId="ws1" tree={{ sections: [] } as unknown as PageTree} labels={labels as never} />
    );
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(submit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();

    await act(() => vi.advanceTimersByTimeAsync(31_000));
    const words = screen.getByRole("alert");
    expect(words.textContent).toMatch(/didn't open|تعذر فتح/);

    fireEvent.click(words.querySelector("button")!);
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(submit).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
