import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { AccountSettingsSection } from "./AccountSettingsSection";

// VITE_REPORT_CURRENCIES_ENABLED unset: Time zone and invoices is as it was.
describe("the store's rates while the switch is off", () => {
  it("are neither shown nor asked for", async () => {
    const calls = fakeBackend({
      "GET /account-settings": { account: { timezone: "Africa/Cairo", contactFormEmail: null, legal: { name: null, company: null, phone: null, address: null, country: null } } },
      "GET /exchange-rates": { base: "EGP", rates: [] },
    });
    renderWithProviders(<AccountSettingsSection />);
    expect(await screen.findByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Currencies for reports" })).not.toBeInTheDocument();
    expect(callsTo(calls, "GET", "/exchange-rates")).toHaveLength(0);
  });
});
