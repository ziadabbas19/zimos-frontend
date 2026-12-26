import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { ExchangeRate } from "@store-builder/api-client";
import { forgetExchangeRates, parseRate, useExchangeRates } from "@/lib/reportCurrencies";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { AccountSettingsSection } from "./AccountSettingsSection";
import { ExchangeRatesSection } from "./ExchangeRatesSection";

vi.mock("@/lib/features", async (original) => ({
  ...(await original<typeof import("@/lib/features")>()),
  REPORT_CURRENCIES_ENABLED: true,
}));

const USD: ExchangeRate = { currency: "USD", rate: 50, setAt: `${new Date().getFullYear()}-12-03T10:00:00.000Z`, setBy: { id: "u1", name: "Mona" } };
const SAR: ExchangeRate = { currency: "SAR", rate: 13.3, setAt: new Date().toISOString(), setBy: { id: "u1", name: "Mona" } };

/** What the report pages would offer, beside the section. */
function Offered() {
  const rates = useExchangeRates("ws_1");
  return <output data-testid="offered">{rates?.rates.map((row) => row.currency).join(",")}</output>;
}

beforeEach(() => {
  forgetExchangeRates();
});

describe("the store's rates in Settings", () => {
  it("reads a rate as the API takes it", () => {
    expect(parseRate(" 50 ")).toBe(50);
    expect(parseRate("3.6725")).toBe(3.6725);
    for (const text of ["", "0", "0.0000001", "-2", "1,5", "abc", "2000000", "1.1234567"]) expect([text, parseRate(text)]).toEqual([text, null]);
  });

  it("lists each rate with who wrote it, adds one, changes one and removes one", async () => {
    const calls = fakeBackend({
      "GET /exchange-rates": { base: "EGP", rates: [USD] },
      "PUT /exchange-rates/SAR": { rate: SAR },
      "PUT /exchange-rates/USD": { rate: { ...USD, rate: 48.5 } },
      "DELETE /exchange-rates/USD": undefined,
    });
    const { user } = renderWithProviders(
      <>
        <ExchangeRatesSection />
        <Offered />
      </>
    );
    expect(await screen.findByText("1 USD = 50.00 EGP")).toBeInTheDocument();
    expect(screen.getByText(/^Mona, Dec 3$/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("offered")).toHaveTextContent("USD"));

    // A currency that already has a rate, and the store's own, are not offered again.
    const currency = screen.getByRole("combobox", { name: "Currency" });
    const codes = within(currency).getAllByRole("option").map((option) => (option as HTMLOptionElement).value);
    expect(codes).not.toContain("USD");
    expect(codes).not.toContain("EGP");
    expect(codes).not.toContain("JPY");
    expect(codes).toContain("SAR");

    await user.selectOptions(currency, "SAR");
    const rate = screen.getByRole("textbox", { name: "How much is 1 SAR in EGP?" });
    await user.type(rate, "0");
    await user.click(screen.getByRole("button", { name: "Add rate" }));
    expect(screen.getByText("Enter a number above zero, with a dot for decimals.")).toBeInTheDocument();
    expect(callsTo(calls, "PUT", "/exchange-rates/SAR")).toHaveLength(0);
    await user.clear(rate);
    await user.type(rate, "13.3");
    await user.click(screen.getByRole("button", { name: "Add rate" }));
    await waitFor(() => expect(callsTo(calls, "PUT", "/exchange-rates/SAR")[0]?.body).toEqual({ rate: 13.3 }));
    expect(await screen.findByText("1 SAR = 13.30 EGP")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("offered")).toHaveTextContent("SAR,USD"));

    await user.click(screen.getByRole("button", { name: "Change the USD rate" }));
    const editing = screen.getByRole("textbox", { name: "How much is 1 USD in EGP?" });
    expect(editing).toHaveValue("50");
    await user.clear(editing);
    await user.type(editing, "48.5");
    await user.click(screen.getByRole("button", { name: "Save rate" }));
    await waitFor(() => expect(callsTo(calls, "PUT", "/exchange-rates/USD")[0]?.body).toEqual({ rate: 48.5 }));
    expect(await screen.findByText("1 USD = 48.50 EGP")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove the USD rate" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Reports read in USD go back to EGP.");
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(callsTo(calls, "DELETE", "/exchange-rates/USD")).toHaveLength(1));
    await waitFor(() => expect(screen.queryByText(/^1 USD = /)).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByTestId("offered")).toHaveTextContent(/^SAR$/));
  });

  it("says the reports are in the store's currency while there is no rate", async () => {
    fakeBackend({ "GET /exchange-rates": { base: "EGP", rates: [] } });
    renderWithProviders(<ExchangeRatesSection />);
    expect(await screen.findByText("No rates yet: your reports are in EGP.")).toBeInTheDocument();
  });

  it("sits under the time zone and invoices", async () => {
    fakeBackend({
      "GET /account-settings": { account: { timezone: "Africa/Cairo", contactFormEmail: null, legal: { name: null, company: null, phone: null, address: null, country: null } } },
      "GET /exchange-rates": { base: "EGP", rates: [USD] },
    });
    renderWithProviders(<AccountSettingsSection />);
    expect(await screen.findByRole("heading", { name: "Currencies for reports" })).toBeInTheDocument();
    expect(await screen.findByText("1 USD = 50.00 EGP")).toBeInTheDocument();
  });
});
