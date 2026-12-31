import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { ApiError, type SignupOptions, type WorkspaceBilling } from "@store-builder/api-client";
import { api, fake, testWorkspace, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";

vi.mock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), MERCHANT_REFERRALS_ENABLED: true }));

import { recallReferral, rememberReferral } from "@/lib/referralInvite";
import { RegisterPage } from "./RegisterPage";
import { WorkspacePickerPage } from "./WorkspacePickerPage";

/** Another merchant's invite link, from the sign-up page to the first store. */

afterEach(() => localStorage.clear());

async function createStore() {
  workspaceMock.workspaces = [];
  api.getSignupOptions.mockResolvedValue(fake({}));
  api.request.mockResolvedValue({ workspace: testWorkspace } as never);
  api.listPublicPlans.mockResolvedValue([]);
  api.checkWorkspaceSlug.mockResolvedValue(fake({ available: true }));
  api.getWorkspaceAccess.mockResolvedValue(fake({ draft: true }));
  api.getWorkspaceBilling.mockResolvedValue(fake<WorkspaceBilling>({ subscription: { status: "draft", billingCycle: "monthly", plan: null }, nextCharge: null, limits: null }));
  renderWithProviders(<WorkspacePickerPage />, { route: "/workspaces" });
  fireEvent.change(await screen.findByLabelText("Store name"), { target: { value: "Nile Shop" } });
  const button = screen.getByRole("button", { name: "Create store" });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
}

describe("signing up from an invite link", () => {
  it("says whose code it is, and keeps it", async () => {
    api.getSignupOptions.mockResolvedValue(fake<SignupOptions>({ planRequired: false, termsRequired: true, termsVersion: "1", verificationRequired: false }));
    api.listPublicPlans.mockResolvedValue([]);
    renderWithProviders(<RegisterPage />, { route: "/register?ref=nile-ab2c", path: "/register", auth: { user: null, status: "guest" } });
    expect(await screen.findByText("NILE-AB2C")).toBeInTheDocument();
    expect(recallReferral()).toBe("NILE-AB2C");
  });

  it("opens the store with the code, once", async () => {
    rememberReferral("NILE-AB2C");
    await createStore();
    await waitFor(() => expect(recallReferral()).toBeNull());
    expect(workspaceMock.createWorkspace).toHaveBeenCalledTimes(1);
    expect(workspaceMock.createWorkspace).toHaveBeenCalledWith("Nile Shop", "nile-shop", expect.objectContaining({ referralCode: "NILE-AB2C" }));
  });

  it("still opens the store when the code is refused", async () => {
    rememberReferral("NILE-AB2C");
    workspaceMock.createWorkspace.mockRejectedValueOnce(new ApiError("This is your own code", 422, "REFERRAL_CODE_OWN"));
    await createStore();
    await waitFor(() => expect(workspaceMock.createWorkspace).toHaveBeenCalledTimes(2));
    expect((workspaceMock.createWorkspace.mock.calls as unknown[][])[1][2]).not.toHaveProperty("referralCode");
    await waitFor(() => expect(recallReferral()).toBeNull());
  });

  it("keeps the code when the store could not be made for another reason", async () => {
    rememberReferral("NILE-AB2C");
    workspaceMock.createWorkspace.mockRejectedValueOnce(new ApiError("Taken", 409, "CONFLICT"));
    await createStore();
    await waitFor(() => expect(workspaceMock.createWorkspace).toHaveBeenCalledTimes(1));
    expect(recallReferral()).toBe("NILE-AB2C");
  });
});
