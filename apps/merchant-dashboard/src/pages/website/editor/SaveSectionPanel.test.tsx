import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { ApiError, SAVED_SECTION_LINK_KEY, type PageSection, type SavedSectionDto } from "@store-builder/api-client";
import { fake } from "@/test/mocks";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SaveSectionPanel } from "./SavedSections";

// A linked section put over the saved one: the content the library had when the section was opened.

const section = fake<PageSection>({ id: "s1", type: "section", rows: [], settings: { [SAVED_SECTION_LINK_KEY]: "saved_1" } });
const saved = (version: string) => fake<SavedSectionDto>({ id: "saved_1", name: "Banner", scope: "global", tree: section, version });

describe("updating a saved section from a page", () => {
  it("asks for a second press when the library holds a newer one", async () => {
    let version = "v1";
    const calls = fakeBackend({
      "GET /saved-sections": () => ({ savedSections: [saved(version)] }),
      "PATCH /saved-sections/saved_1": ({ body }: { body?: unknown }) =>
        (body as { version?: string }).version === version ? { savedSection: saved(version) } : new ApiError("changed", 409, "CHANGED_ELSEWHERE"),
    });
    const { user } = renderWithProviders(<SaveSectionPanel section={section} onChange={() => undefined} />);
    await waitFor(() => expect(callsTo(calls, "GET", "/saved-sections")).toHaveLength(1));
    version = "v2";
    const button = screen.getByRole("button", { name: "Update the saved section with this content" });
    await user.click(button);
    expect(await screen.findByText(/press the button again/)).toBeInTheDocument();
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    expect(await screen.findByText(/^Saved section updated/)).toBeInTheDocument();
    expect(callsTo(calls, "PATCH", "/saved_1").map((c) => (c.body as { version?: string }).version)).toEqual(["v1", "v2"]);
  });
});
