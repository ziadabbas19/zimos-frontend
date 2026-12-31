import { afterEach, describe, expect, it } from "vitest";
import type { LostOrderRecovery } from "@store-builder/api-client";
import { saveRecoveryPrefill, takeRecoveryPrefill } from "./recoveryPrefill";

const recovery = (country: string, province: string) =>
  ({
    contact: { fullName: "Salma", phone: null, email: null },
    shippingAddress: { country, province, city: "Center", addressLine: "1 Main St" },
    items: [],
    source: "store",
    couponCode: null,
  }) as unknown as LostOrderRecovery;

afterEach(() => sessionStorage.clear());

describe("the address a recovery link brings back", () => {
  it.each([
    ["EG", "الجيزة (Giza)", "giza"],
    ["SA", "Riyadh Region", "Riyadh Region"],
  ])("fills the region of an address in %s", (country, province, region) => {
    saveRecoveryPrefill("shop", recovery(country, province));
    expect(takeRecoveryPrefill("shop")).toEqual({ fullName: "Salma", country, governorate: region, city: "Center", address: "1 Main St" });
    expect(takeRecoveryPrefill("shop")).toBeNull();
  });
});
