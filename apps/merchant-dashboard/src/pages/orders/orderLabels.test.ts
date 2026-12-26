import { describe, expect, it } from "vitest";
import type { Order } from "@store-builder/api-client";
import { hasConfirmation } from "./orderLabels";

const order = (fields: Partial<Order>) => ({ paymentMethod: "cod", confirmationState: "pending", ...fields }) as Order;

describe("whether an order has a confirmation call", () => {
  it("has one when it is paid on delivery or by a hand transfer", () => {
    expect(hasConfirmation(order({}))).toBe(true);
    expect(hasConfirmation(order({ paymentMethod: "bank_transfer", manualPayment: {} as Order["manualPayment"] }))).toBe(true);
  });

  it("does not wait for a call when it was paid online or at the till", () => {
    expect(hasConfirmation(order({ paymentMethod: "card" }))).toBe(false);
    expect(hasConfirmation(order({ paymentMethod: "cash" as Order["paymentMethod"] }))).toBe(false);
  });

  it("keeps an answer somebody gave, however it is paid", () => {
    expect(hasConfirmation(order({ paymentMethod: "card", confirmationState: "confirmed" }))).toBe(true);
  });
});
