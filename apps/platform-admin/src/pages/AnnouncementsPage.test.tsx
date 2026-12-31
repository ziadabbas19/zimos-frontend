import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/Toast";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { AnnouncementsPage } from "./AnnouncementsPage";

/** The page and the store list it loads share one answer about the plans, and it reads in the language chosen. */

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ can: () => true, user: { id: "me", platformRole: "creator" } }) }));

let plans: ReturnType<typeof vi.spyOn>;

function open() {
  render(
    <LocaleProvider>
      <ToastProvider>
        <MemoryRouter>
          <AnnouncementsPage />
        </MemoryRouter>
      </ToastProvider>
    </LocaleProvider>
  );
}

beforeEach(() => {
  vi.spyOn(apiClient, "adminListAnnouncements").mockResolvedValue([] as never);
  vi.spyOn(apiClient, "adminListWorkspaces").mockResolvedValue([] as never);
  vi.spyOn(apiClient, "adminListSubscriptions").mockResolvedValue([] as never);
  plans = vi.spyOn(apiClient, "adminListPlans").mockResolvedValue([] as never);
});
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("the announcements page", () => {
  it("asks for the plans once", async () => {
    open();
    await screen.findByRole("heading", { name: "Announcements" });
    await waitFor(() => expect(apiClient.adminListWorkspaces).toHaveBeenCalled());
    await screen.findByText("No announcements yet.");
    expect(plans).toHaveBeenCalledTimes(1);
  });

  it("reads in Arabic in the Arabic console", async () => {
    localStorage.setItem("zimos.console.locale", "ar");
    open();
    await screen.findByRole("heading", { name: "الإعلانات" });
    expect(screen.queryByText("Announcements")).toBeNull();
  });
});
