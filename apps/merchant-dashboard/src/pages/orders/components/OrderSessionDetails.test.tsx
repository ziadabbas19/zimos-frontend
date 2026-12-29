import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import type { OrderTimelineEvent } from "@store-builder/api-client";
import { renderWithProviders } from "@/test/renderWithProviders";
import { useLastActionText } from "./OrderSessionDetails";

function LastAction({ action }: { action: string }) {
  const event = {
    id: "audit:1",
    type: "audit",
    at: "2026-10-09T09:00:00.000Z",
    actor: { type: "system", name: null },
    data: { action, entity: "order", before: null, after: null },
  } as unknown as OrderTimelineEvent;
  return <p>{useLastActionText()(event)}</p>;
}

/** Every audit action the API puts on an order's timeline (orders/orderTimeline.js). */
const ACTIONS = [
  "order.update", "order.meta_update", "order.items_update", "order.archive", "order.unarchive",
  "order.financial_state_change", "order.payment_received", "order.payment_expired", "order.switched_to_cod", "order.reopened_after_payment",
  "order.dispute_opened", "order.dispute_won", "order.dispute_lost", "order.dispute_accepted", "order.dispute_reopened",
  "order.blocked", "order.blocked_and_cancelled", "order.risk_approved",
  "order.manual_payment_submitted", "order.manual_payment_approved", "order.manual_payment_rejected",
  "order.whatsapp_confirm", "order.upsell_accepted", "order.funnel_offer_merged", "order.funnel_offer_separate",
  "order.pos_status", "order.return_restock", "order.shipment_draft", "order.shipment_draft_discard",
  "shipment.create", "shipment.update", "shipment.auto_booking_failed", "shipment.booking_not_saved", "shipment.carrier_cancel_unconfirmed",
];

describe("the order page's last action", () => {
  it("says a payment change in the dashboard's language", () => {
    const { unmount } = renderWithProviders(<LastAction action="order.financial_state_change" />, { locale: "ar" });
    expect(screen.getByText(/^آخر إجراء: تغيّرت حالة الدفع، /)).toBeInTheDocument();
    unmount();
    renderWithProviders(<LastAction action="order.financial_state_change" />);
    expect(screen.getByText(/^Last action: Payment status changed, /)).toBeInTheDocument();
  });

  it.each(ACTIONS)("has Arabic words for %s", (action) => {
    renderWithProviders(<LastAction action={action} />, { locale: "ar" });
    const what = screen.getByText(/^آخر إجراء: /).textContent!.split("،")[0];
    expect(what).not.toMatch(/[A-Za-z]/);
  });
});
