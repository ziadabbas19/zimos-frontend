import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { MerchantReferrals } from "@store-builder/api-client";
import { api, testWorkspace } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ReferAndEarnPage } from "./ReferAndEarnPage";

const PATH = `/workspaces/${testWorkspace.id}/merchant-referrals`;

const closed: MerchantReferrals = { code: null, active: true, share: { rateBp: 3000, payments: null }, totals: [], stores: [], total: 0 };
const opened: MerchantReferrals = { ...closed, code: "NILE-AB2C" };
const earning: MerchantReferrals = {
  ...opened,
  totals: [{ currency: "EGP", pending: 9000, paid: 18000 }],
  stores: [
    { id: "ws_9", name: "Delta", joinedAt: "2026-12-01T10:00:00Z", state: "subscribed", earned: [{ currency: "EGP", amount: 27000 }] },
    { id: "ws_8", name: "Cairo", joinedAt: "2026-11-20T10:00:00Z", state: "trial", earned: [] },
  ],
  total: 3,
};

function open(data: MerchantReferrals, locale?: "ar") {
  api.request.mockResolvedValue(data as never);
  return renderWithProviders(<ReferAndEarnPage />, { route: "/referrals", locale });
}

describe("Refer & earn", () => {
  it("is a closed present until the owner opens it, and opening it makes the code", async () => {
    const { user } = open(closed);
    expect(await screen.findByRole("heading", { name: "Your gift: 30% of every subscription" })).toBeInTheDocument();
    // No figures and no empty table before there is a code to have earned them.
    expect(screen.queryByText("To be paid to you")).not.toBeInTheDocument();
    expect(screen.queryByText("Nobody has joined yet")).not.toBeInTheDocument();

    api.request.mockResolvedValue(opened as never);
    await user.click(screen.getByRole("button", { name: "Open your gift" }));
    expect(await screen.findByText("NILE-AB2C")).toBeInTheDocument();
    expect(api.request).toHaveBeenLastCalledWith(`${PATH}/code`, { method: "POST" });
    expect(screen.getByText("Nobody has joined yet")).toBeInTheDocument();
    expect(document.querySelector('[data-slot="gift-mark"]')).toHaveAttribute("data-open");
  });

  it("stays closed, with the button to try again, when the code could not be made", async () => {
    const { user } = open(closed);
    const button = await screen.findByRole("button", { name: "Open your gift" });
    api.request.mockRejectedValue(new Error("down"));
    await user.click(button);
    await waitFor(() => expect(screen.getByRole("button", { name: "Open your gift" })).toBeEnabled());
    expect(document.querySelector('[data-slot="referral-code"]')).toBeNull();
  });

  it("sends the code and the sign-up link on WhatsApp", async () => {
    open(opened);
    const link = await screen.findByRole("link", { name: "Send on WhatsApp" });
    const text = new URL(link.getAttribute("href") ?? "").searchParams.get("text");
    expect(text).toContain("NILE-AB2C");
    expect(text).toContain("/register?ref=NILE-AB2C");
  });

  it("shows what is waiting, what was paid, and the stores that joined, a page at a time", async () => {
    const { user } = open(earning);
    const table = await screen.findByRole("table");
    expect(within(table).getByText("Delta").closest("tr")).toHaveTextContent(/Subscribed.*270/);
    expect(within(table).getByText("Cairo").closest("tr")).toHaveTextContent("On trial");
    expect(screen.getByText("To be paid to you").closest("[class]")?.parentElement?.parentElement).toHaveTextContent("90");

    api.request.mockResolvedValue({ ...earning, stores: [earning.stores[1], { id: "ws_7", name: "Luxor", joinedAt: "2026-10-01T10:00:00Z", state: "stopped", earned: [] }] } as never);
    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(await screen.findByText("Luxor")).toBeInTheDocument();
    expect(api.request).toHaveBeenLastCalledWith(`${PATH}?offset=2`);
    // The one already here is not listed twice, and there is nothing more to load.
    expect(screen.getAllByText("Cairo")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });

  it("says a switched-off code can't be used, and offers no way to send it", async () => {
    open({ ...opened, active: false });
    expect(await screen.findByText(/Your code is switched off/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Send on WhatsApp" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /invite link/ })).not.toBeInTheDocument();
  });

  it("says for how many payments the share runs when it is not every one, in Arabic too", async () => {
    open({ ...closed, share: { rateBp: 2500, payments: 3 } }, "ar");
    expect(await screen.findByRole("heading", { name: /هديتك: 25% من أول (3|٣) دفعات لكل متجر/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "افتح هديتك" })).toBeInTheDocument();
  });
});
