import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/Toast";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { SuggestionsPage } from "./SuggestionsPage";

/** Every suggestion can be reached: the API gives at most 100 at a time and refuses to be asked for more. */

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ can: () => true, user: { id: "me", platformRole: "creator" } }) }));

const asked = () => vi.mocked(apiClient.request).mock.calls.map(([path]) => new URL(String(path), "http://x").searchParams);

beforeEach(() => {
  vi.spyOn(apiClient, "request").mockImplementation(async (path: string) => {
    const params = new URL(path, "http://x").searchParams;
    if (Number(params.get("limit")) > 100) throw new Error("422");
    const from = Number(params.get("offset") ?? 0);
    const suggestions = Array.from({ length: Math.min(50, 160 - from) }, (_, i) => ({
      id: `s${from + i}`,
      title: `Idea ${from + i}`,
      description: "",
      category: "feature",
      status: "new",
      contact: null,
      adminReply: null,
      createdAt: "2026-12-01T00:00:00Z",
      workspace: { id: "w", name: "Store" },
      user: null,
    }));
    return { suggestions, total: 160, counts: { new: 160, under_review: 0, planned: 0, done: 0 } } as never;
  });
});
afterEach(() => vi.restoreAllMocks());

describe("Suggestions", () => {
  it("reaches the ones past the first hundred", async () => {
    render(
      <LocaleProvider>
        <ToastProvider>
          <MemoryRouter>
            <SuggestionsPage />
          </MemoryRouter>
        </ToastProvider>
      </LocaleProvider>
    );
    await screen.findByText("Idea 0");
    for (const first of ["Idea 50", "Idea 100", "Idea 150"]) {
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      await waitFor(() => expect(screen.getByText(first)).toBeTruthy());
    }
    expect(asked().every((p) => Number(p.get("limit")) <= 100)).toBe(true);
  });
});
