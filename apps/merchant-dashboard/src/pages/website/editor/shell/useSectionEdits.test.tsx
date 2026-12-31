import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import type { PageSection } from "@store-builder/api-client";
import { renderWithProviders } from "@/test/renderWithProviders";
import { BLOCK_PRESETS, createSection } from "../blocks";
import { codeSaved } from "../waitingCode";
import { markCodeSaved } from "./treeTools";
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

describe("the code of an HTML section, stored after its field closed", () => {
  it("is noted on the page as it is by then", async () => {
    const code: PageSection = { id: "s2", type: "section", settings: { hidden: true }, rows: [{ id: "r2", type: "row", columns: [{ id: "c2", type: "column", span: 12, elements: [{ id: "e2", type: "html_block", props: { blockId: "abcdefgh12" } }] }] }] };
    expect(markCodeSaved([first, code], "abcdefgh12", "now")).toEqual([first, { ...code, rows: [{ ...code.rows[0], columns: [{ ...code.rows[0].columns[0], elements: [{ id: "e2", type: "html_block", props: { blockId: "abcdefgh12", savedAt: "now" } }] }] }] }]);
    const untouched = [first];
    expect(markCodeSaved(untouched, "abcdefgh12", "now")).toBe(untouched);
  });

  it("does not put a section back that was deleted meanwhile", async () => {
    const { user } = renderWithProviders(<Editor />);
    await user.click(screen.getByRole("button", { name: "Delete it" }));
    act(() => codeSaved("abcdefgh12", "now"));
    expect(screen.getByText("home: 0")).toBeInTheDocument();
  });
});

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
