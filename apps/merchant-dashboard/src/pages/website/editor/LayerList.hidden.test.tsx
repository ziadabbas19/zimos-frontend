import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import type { PageSection } from "@store-builder/api-client";
import { renderWithProviders } from "@/test/renderWithProviders";
import { BLOCK_PRESETS, createSection } from "./blocks";
import { LayerList } from "./LayerList";

const section = (id: string): PageSection => ({ ...createSection(BLOCK_PRESETS[0], "en"), id });
const page = ["a", "b", "c"].map(section);
/** The one in the middle is hidden. */
const isHidden = (s: PageSection) => s.id === "b";

function show(props: Partial<Parameters<typeof LayerList>[0]> = {}) {
  const onMove = vi.fn();
  const onInsertAt = vi.fn();
  const onHideHiddenChange = vi.fn();
  const view = renderWithProviders(
    <LayerList
      sections={page}
      selectedId={null}
      insertIndex={null}
      onSelect={vi.fn()}
      onDelete={vi.fn()}
      onMove={onMove}
      onInsertAt={onInsertAt}
      onToggleHidden={vi.fn()}
      isHidden={isHidden}
      onHideHiddenChange={onHideHiddenChange}
      {...props}
    />
  );
  return { ...view, onMove, onInsertAt, onHideHiddenChange };
}

const rows = () => document.querySelectorAll('[data-slot="section-row"]');
const apart = () => document.querySelector('[data-slot="hidden-sections"]');

describe("the hidden sections of a page, in the section list", () => {
  it("come after the others, with nothing to drag, and fold away", async () => {
    const { user, onHideHiddenChange } = show();
    expect(rows()).toHaveLength(3);
    expect(apart()?.textContent).toContain("1 hidden section");
    expect(apart()?.querySelectorAll('[data-slot="section-row"]')).toHaveLength(1);
    expect(apart()?.querySelector('[data-slot="section-row-handle"]')).toBeNull();
    await user.click(screen.getByRole("button", { name: "Hide", expanded: true }));
    expect(onHideHiddenChange).toHaveBeenCalledWith(true);
  });

  it("are only counted while folded", () => {
    show({ hideHidden: true });
    expect(rows()).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Show", expanded: false })).toBeTruthy();
  });

  it("do not stand in the way of a move: one step passes over them", async () => {
    const { user, onMove } = show();
    await user.click(screen.getAllByRole("button", { name: /^Actions for/ })[0]);
    await user.click(await screen.findByRole("menuitem", { name: "Move down" }));
    expect(onMove).toHaveBeenCalledWith(0, 2);
  });

  it("stay in their place where the editor does not group them, and a page without any says nothing", () => {
    const { unmount } = show({ onHideHiddenChange: undefined });
    expect(apart()).toBeNull();
    expect(rows()).toHaveLength(3);
    unmount();
    show({ isHidden: () => false });
    expect(apart()).toBeNull();
  });
});
