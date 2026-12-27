import { useState } from "react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PageTree, Workspace } from "@store-builder/api-client";
import { StorefrontPreview, type PreviewCanvas } from "@/components/StorefrontPreview";
import { fake, workspaceMock } from "@/test/mocks";
import { apiClient } from "@/lib/apiClient";
import { renderWithProviders } from "@/test/renderWithProviders";
import { WornLookContext, useWornLook } from "./wornLook";

/** A site not published yet may wear another imported template than the live store: the editor follows the site. */

const Worn = () => <p>{useWornLook() ?? "none"}</p>;

describe("which template the editor's panels are for", () => {
  beforeEach(() => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", themeSettings: { xsLook: "05" } });
  });

  it("is the one of the look being edited, none included", () => {
    const { rerender } = render(<WornLookContext value="12"><Worn /></WornLookContext>);
    expect(screen.getByText("12")).toBeInTheDocument();
    rerender(<WornLookContext value={null}><Worn /></WornLookContext>);
    expect(screen.getByText("none")).toBeInTheDocument();
  });

  it("is the live store's anywhere else", () => {
    render(<Worn />);
    expect(screen.getByText("05")).toBeInTheDocument();
  });
});

describe("the preview when the look wears another template", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(apiClient.me).mockResolvedValue({} as never);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("is drawn again by the storefront, and only then", async () => {
    const submit = vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(() => {});
    const tree = { sections: [] } as unknown as PageTree;
    const shown = (canvas: Partial<PreviewCanvas>) => (
      <StorefrontPreview workspaceId="ws1" tree={tree} labels={{} as never} canvas={{ selectedId: null, labels: {}, strings: {}, onSelect: vi.fn(), onInsert: vi.fn(), ...canvas } as unknown as PreviewCanvas} />
    );
    let show: (canvas: Partial<PreviewCanvas>) => void = () => {};
    const Editor = () => {
      const [canvas, setCanvas] = useState<Partial<PreviewCanvas>>({ xsLook: "05" });
      show = setCanvas;
      return shown(canvas);
    };
    renderWithProviders(<Editor />);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(submit).toHaveBeenCalledTimes(1);

    act(() => show({ xsLook: "05", shell: { header: { menu: [] }, footer: null, xsLook: "05" } }));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(submit).toHaveBeenCalledTimes(1);

    act(() => show({ xsLook: "12", shell: { header: { menu: [] }, footer: null, xsLook: "12" } }));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(submit).toHaveBeenCalledTimes(2);
  });
});
