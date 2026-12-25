import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { ApiError, type Order, type PaymentDispute, type PaymentTimeline } from "@store-builder/api-client";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { DisputesPage } from "./DisputesPage";
import { OrderDisputesSection } from "./OrderDisputesSection";
import { daysLeft } from "./disputeStrings";

/** A day `n` days from today, as the API keeps a deadline ("2027-01-05"). */
function dayFromToday(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const dispute = (over: Partial<PaymentDispute>): PaymentDispute =>
  fake<PaymentDispute>({
    id: "dp_1",
    orderId: "ord_1",
    orderNumber: "#1024",
    paymentId: "pay_1",
    providerCode: "paymob",
    amount: 25000,
    currency: "EGP",
    reason: "fraudulent",
    status: "needs_response",
    openedAt: "2026-12-10T10:00:00.000Z",
    respondBy: null,
    closedAt: null,
    note: null,
    recordedBy: null,
    statusHistory: [],
    ...over,
  });

const order = fake<Order>({ id: "ord_1", orderNumber: "#1024", currency: "EGP", totalAmount: "30000", paymentMethod: "card" });
const timeline = fake<PaymentTimeline>({
  attempts: [{ id: "pay_1", providerCode: "paymob", status: "captured", amount: "25000", method: "card", currency: "EGP" }],
});

describe("DisputesPage", () => {
  it("keeps each deadline on the page, with the days left while the dispute is open", async () => {
    const calls = fakeBackend({
      "GET /payment-disputes": {
        disputes: [
          dispute({ id: "dp_1", respondBy: dayFromToday(3) }),
          dispute({ id: "dp_2", orderNumber: "#1025", respondBy: dayFromToday(-2), status: "under_review" }),
          dispute({ id: "dp_3", orderNumber: "#1026", respondBy: dayFromToday(-9), status: "won", closedAt: "2026-12-20T10:00:00.000Z" }),
        ],
        nextBefore: null,
      },
    });
    renderWithProviders(<DisputesPage />);
    expect(await screen.findByText("3 days left")).toBeInTheDocument();
    expect(screen.getByText("Overdue")).toBeInTheDocument();
    // Closed: the day stays, the countdown goes.
    expect(screen.getAllByText(/days left|Overdue/)).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "#1024" })[0]).toHaveAttribute("href", "/orders/ord_1");
    // The two still open, as one sum.
    expect(screen.getByText(/^2 open disputes, EGP\s500$/)).toBeInTheDocument();
    expect(callsTo(calls, "GET", "/workspaces/ws_1/payment-disputes")).toHaveLength(1);
  });

  it("asks the server for the open ones, and for those opened lately", async () => {
    const calls = fakeBackend({ "GET /payment-disputes": { disputes: [dispute({})], nextBefore: null } });
    const { user } = renderWithProviders(<DisputesPage />);
    await screen.findAllByText("#1024");
    await user.click(screen.getByRole("button", { name: "Still open" }));
    await waitFor(() => expect(calls.some((c) => c.path.includes("status=open"))).toBe(true));
    await user.click(screen.getByRole("button", { name: /Any time$/ }));
    await user.click(screen.getByRole("button", { name: "Last 90 days" }));
    await waitFor(() => expect(calls.some((c) => c.path.includes("status=open") && c.path.includes("from="))).toBe(true));
  });

  it("changes a dispute's status from its row", async () => {
    const calls = fakeBackend({
      "GET /payment-disputes": { disputes: [dispute({})], nextBefore: null },
      "PATCH /payment-disputes/dp_1": { dispute: dispute({ status: "won", closedAt: "2026-12-22T10:00:00.000Z" }) },
    });
    const { user } = renderWithProviders(<DisputesPage />);
    await user.click((await screen.findAllByText("Fraudulent"))[0]);
    const dialog = await screen.findByRole("dialog");
    await user.selectOptions(within(dialog).getByLabelText("Status"), "won");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(callsTo(calls, "PATCH", "/workspaces/ws_1/payment-disputes/dp_1")).toHaveLength(1));
    expect(callsTo(calls, "PATCH", "/payment-disputes/dp_1")[0].body).toEqual({ status: "won" });
    expect((await screen.findAllByText("Won")).length).toBeGreaterThan(0);
  });

  it("says where a dispute is recorded when there is none", async () => {
    fakeBackend({ "GET /payment-disputes": { disputes: [], nextBefore: null } });
    renderWithProviders(<DisputesPage />);
    expect(await screen.findByText("No disputes")).toBeInTheDocument();
  });
});

describe("Recording a dispute from the order page", () => {
  it("records it against the order's card payment, in minor units, with its deadline", async () => {
    api.getPaymentTimeline.mockResolvedValue(timeline);
    const recorded = dispute({ amount: 15000, respondBy: dayFromToday(5) });
    const calls = fakeBackend({
      "GET /payment-disputes": { disputes: [], nextBefore: null },
      "POST /payment-disputes": { dispute: recorded },
    });
    const { user } = renderWithProviders(<OrderDisputesSection order={order} onChanged={() => undefined} />);
    expect(await screen.findByText("No dispute on this order.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Record a dispute" }));
    const dialog = await screen.findByRole("dialog");
    const amount = await within(dialog).findByLabelText(/Amount disputed/);
    // The whole payment until something else is typed, and never more than it.
    expect(amount).toHaveValue("250.00");
    await user.clear(amount);
    await user.type(amount, "150");
    await user.selectOptions(within(dialog).getByLabelText(/Reason/), "not_received");
    await user.type(within(dialog).getByLabelText(/Respond by/), dayFromToday(5));
    await user.click(within(dialog).getByRole("button", { name: "Record a dispute" }));

    await waitFor(() => expect(callsTo(calls, "POST", "/workspaces/ws_1/payment-disputes")).toHaveLength(1));
    expect(callsTo(calls, "POST", "/payment-disputes")[0].body).toEqual({
      orderId: "ord_1",
      amount: 15000,
      reason: "not_received",
      paymentId: "pay_1",
      respondBy: dayFromToday(5),
    });
    expect(await screen.findByText("5 days left")).toBeInTheDocument();
  });

  it("says so when the order already has an open dispute", async () => {
    api.getPaymentTimeline.mockResolvedValue(timeline);
    fakeBackend({
      "GET /payment-disputes": { disputes: [], nextBefore: null },
      "POST /payment-disputes": new ApiError("Conflict", 409, "DISPUTE_ALREADY_OPEN"),
    });
    const { user } = renderWithProviders(<OrderDisputesSection order={order} onChanged={() => undefined} />);
    await user.click(await screen.findByRole("button", { name: "Record a dispute" }));
    const dialog = await screen.findByRole("dialog");
    await within(dialog).findByLabelText(/Amount disputed/);
    await user.click(within(dialog).getByRole("button", { name: "Record a dispute" }));
    expect(await within(dialog).findByText("This order already has an open dispute.")).toBeInTheDocument();
  });

  it("is not on a cash on delivery order that has none", async () => {
    fakeBackend({ "GET /payment-disputes": { disputes: [], nextBefore: null } });
    renderWithProviders(<OrderDisputesSection order={fake<Order>({ ...order, paymentMethod: "cod" })} onChanged={() => undefined} />);
    await waitFor(() => expect(api.request).toHaveBeenCalled());
    expect(screen.queryByText("Disputes")).not.toBeInTheDocument();
  });

  it("counts the days to a deadline from today, in the store's own day", () => {
    expect(daysLeft(dayFromToday(0))).toBe(0);
    expect(daysLeft(dayFromToday(1))).toBe(1);
    expect(daysLeft(dayFromToday(-1))).toBe(-1);
  });
});
