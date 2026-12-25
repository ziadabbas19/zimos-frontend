import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import type { PageSection } from "@store-builder/api-client";
import { renderWithProviders } from "@/test/renderWithProviders";
import { BLOCK_PRESETS, createSection } from "../blocks";
import type { EditorDocument } from "./useEditorDocument";
import { useSectionEdits } from "./useSectionEdits";

// "Undo" on a deleted section puts it back on the page it was deleted from, and is gone once another page is open.

const first = createSection(BLOCK_PRESETS[0], "en");

function Editor() {
  const [seededPageId, setPage] = useState("home");
  const [pages, setPages] = useState<Record<string, PageSection[]>>({ home: [first], about: [] });
  const sections = pages[seededPageId];
  const setSections = (change: (prev: PageSection[]) => PageSection[]) => setPages((all) => ({ ...all, [seededPageId]: change(all[seededPageId]) }));
  const doc = { sections, setSections, seededPageId } as unknown as EditorDocument;
  const edits = useSectionEdits({ doc, selectedSectionId: null, onSelect: vi.fn(), onDeselect: vi.fn() });
  return (
    <>
      <p>
        {seededPageId}: {sections.length}
      </p>
      <button onClick={() => edits.act(first.id, "delete")}>Delete it</button>
      <button onClick={() => setPage("about")}>Other page</button>
    </>
  );
}

describe("a deleted section's undo", () => {
  it("brings it back on its own page", async () => {
    const { user } = renderWithProviders(<Editor />);
    await user.click(screen.getByRole("button", { name: "Delete it" }));
    expect(screen.getByText("home: 0")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByText("home: 1")).toBeInTheDocument();
  });

  it("is not offered over another page", async () => {
    const { user } = renderWithProviders(<Editor />);
    await user.click(screen.getByRole("button", { name: "Delete it" }));
    await user.click(screen.getByRole("button", { name: "Other page" }));
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(screen.getByText("about: 0")).toBeInTheDocument();
  });
});
