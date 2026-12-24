import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { rememberPendingInvite } from "@/lib/pendingInvite";
import type { PublicPlan, SignupOptions } from "@store-builder/api-client";
import { RegisterPage } from "./RegisterPage";

const plansRequired = () => {
  api.getSignupOptions.mockResolvedValue(fake<SignupOptions>({ planRequired: true, termsRequired: true, termsVersion: "1", verificationRequired: false }));
  api.listPublicPlans.mockResolvedValue([fake<PublicPlan>({ id: "plan_1", name: "Basic", monthlyPriceAmount: 29900, yearlyPriceAmount: 299000, currency: "EGP", features: [] })]);
};

afterEach(() => sessionStorage.clear());

describe("the sign-up form", () => {
  it("asks for no username, and sends none: the server makes one from the email", async () => {
    api.getSignupOptions.mockResolvedValue(fake<SignupOptions>({ planRequired: false, termsRequired: true, termsVersion: "1", verificationRequired: false }));
    api.listPublicPlans.mockResolvedValue([]);
    const register = vi.fn().mockResolvedValue(null);
    const { user } = renderWithProviders(<RegisterPage />, { route: "/register", path: "/register", auth: { user: null, status: "guest", register } });

    await user.type(await screen.findByLabelText("Full name"), "Mona Adel");
    expect(screen.queryByLabelText("Username")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Email"), "mona@zimos.test");
    await user.type(screen.getByLabelText("Phone"), "01012345678");
    await user.type(screen.getByLabelText("Password"), "Passw0rd!123");
    await user.type(screen.getByLabelText("Confirm password"), "Passw0rd!123");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => expect(register).toHaveBeenCalledTimes(1));
    expect(register.mock.calls[0][0]).toMatchObject({ fullName: "Mona Adel", email: "mona@zimos.test" });
    expect(register.mock.calls[0][0]).not.toHaveProperty("username");
  });
});

describe("sign-up sent from a team invite", () => {
  it("fills in the invited address and asks for no plan, as the server asks none of an invitee", async () => {
    plansRequired();
    rememberPendingInvite({ token: "ef".repeat(32), email: "new@zimos.test" });
    renderWithProviders(<RegisterPage />, { route: "/register", path: "/register", auth: { user: null, status: "guest" } });

    expect(await screen.findByLabelText("Email")).toHaveValue("new@zimos.test");
    expect(screen.queryByRole("heading", { name: "Choose your plan" })).not.toBeInTheDocument();
  });

  it("still starts with the plan for anyone else", async () => {
    plansRequired();
    renderWithProviders(<RegisterPage />, { route: "/register", path: "/register", auth: { user: null, status: "guest" } });
    expect(await screen.findByRole("heading", { name: "Choose your plan" })).toBeInTheDocument();
  });
});
