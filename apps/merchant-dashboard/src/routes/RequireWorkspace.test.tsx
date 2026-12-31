import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { currentPath, renderWithProviders } from "@/test/renderWithProviders";
import { workspaceMock } from "@/test/mocks";
import { WorkspacePickerPage } from "@/pages/WorkspacePickerPage";
import { RequireWorkspace } from "./RequireWorkspace";

const unread = { workspaces: [], currentWorkspace: null, error: new Error("offline") };

describe("a page load that couldn't read the store list", () => {
  it("says so in place and tries again, instead of asking a merchant with stores to set one up", async () => {
    const { user } = renderWithProviders(<RequireWorkspace />, { route: "/orders", path: "/orders", workspace: unread });

    expect(screen.getByRole("alert")).toHaveTextContent("We couldn't load your stores");
    // The address asked for is kept for when the list comes.
    expect(currentPath()).toBe("/orders");

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(workspaceMock.refresh).toHaveBeenCalledTimes(1);
  });

  it("the store page itself does not offer the first-store form either", () => {
    renderWithProviders(<WorkspacePickerPage />, { locale: "ar", workspace: unread });
    expect(screen.getByRole("alert")).toHaveTextContent("تعذّر تحميل متاجرك");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("an account that has no store still goes to set one up", () => {
    renderWithProviders(<RequireWorkspace />, { route: "/orders", path: "/orders", workspace: { workspaces: [], currentWorkspace: null } });
    expect(currentPath()).toBe("/workspaces");
  });
});
