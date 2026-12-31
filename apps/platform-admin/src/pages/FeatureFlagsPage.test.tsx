import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/Toast";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import * as adminApi from "@/lib/adminApi";
import { FeatureFlagsPage } from "./FeatureFlagsPage";

/** The API writes a flag whole: a change here must not undo what someone else changed since the page was opened. */

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ can: () => true, user: { id: "me", platformRole: "creator" } }) }));
vi.mock("@/lib/adminApi", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/adminApi")>()), listWorkspaceRows: vi.fn() }));

const FLAG = { id: "f1", key: "checkout.v2", description: "New checkout", enabled: false, rollout: 0, targetWorkspaceIds: ["a"], createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" };
// Another admin, meanwhile.
const NOW = { ...FLAG, description: "Reworded", rollout: 40, targetWorkspaceIds: ["a", "b"] };
let save: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  vi.mocked(adminApi).listWorkspaceRows.mockResolvedValue(
    ["a", "b", "c"].map((id) => ({ workspace: { id, name: `Store ${id}`, slug: id }, subscription: null })) as never
  );
  vi.spyOn(apiClient, "adminListFeatureFlags").mockResolvedValueOnce([FLAG]).mockResolvedValue([NOW]);
  save = vi.spyOn(apiClient, "adminSaveFeatureFlag").mockImplementation(async (body) => ({ ...NOW, ...body }) as never);
  render(
    <LocaleProvider>
      <ToastProvider>
        <MemoryRouter>
          <FeatureFlagsPage />
        </MemoryRouter>
      </ToastProvider>
    </LocaleProvider>
  );
  await screen.findByText("checkout.v2");
});
afterEach(() => vi.restoreAllMocks());

describe("changing a feature flag", () => {
  it("turns it on and keeps the rest as it stands now", async () => {
    fireEvent.click(screen.getByRole("switch", { name: /checkout\.v2/ }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0][0]).toEqual({ id: "f1", key: "checkout.v2", description: "Reworded", enabled: true, rollout: 40, targetWorkspaceIds: ["a", "b"] });
  });

  it("adds and removes only the stores ticked here", async () => {
    fireEvent.click(screen.getByRole("button", { name: /Targets/ }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByLabelText(/Store a/));
    fireEvent.click(within(dialog).getByLabelText(/Store c/));
    fireEvent.click(within(dialog).getByRole("button", { name: "Save targets" }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0][0]).toMatchObject({ rollout: 40, targetWorkspaceIds: ["b", "c"] });
  });
});
