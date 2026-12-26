import { describe, expect, it, vi } from "vitest";
import type { StorefrontMeta } from "@store-builder/api-client";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

import { whatsappNumber } from "./egypt";
import { storePhone, storeWhatsapp } from "./storeLocale";

const store = (extra: Record<string, unknown>) => ({ id: "shop", themeSettings: {}, ...extra }) as unknown as StorefrontMeta;
const info = { email: "", phone: "0223456789", address: "", cards: [] };
const floatingWhatsapp = { phone: "201012345678", message: "" };

describe("the number a store is reached on", () => {
  it("is the store phone, and WhatsApp's is its button's", () => {
    expect(storePhone(store({ storeInfo: info, floatingWhatsapp }))).toBe("0223456789");
    expect(storeWhatsapp(store({ storeInfo: info, floatingWhatsapp }))).toBe("201012345678");
  });

  it("falls back from one to the other, and an older store's own number still wins", () => {
    expect(storePhone(store({ floatingWhatsapp }))).toBe("201012345678");
    expect(storeWhatsapp(store({ storeInfo: info }))).toBe("0223456789");
    expect(storePhone(store({ storeInfo: info, themeSettings: { phone: "01098765432" } }))).toBe("01098765432");
    expect(storePhone(store({}))).toBeNull();
  });
});

describe("whatsappNumber", () => {
  it("opens a local mobile with its country code, and never a landline", () => {
    expect(whatsappNumber("01012345678")).toBe("201012345678");
    expect(whatsappNumber("+966501234567")).toBe("966501234567");
    expect(whatsappNumber("0223456789")).toBeNull();
  });
});
