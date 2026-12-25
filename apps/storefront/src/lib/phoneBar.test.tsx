import { describe, expect, it } from "vitest";
import { buyBarIsCard, floatingToolbarOf, whatsappHrefOf } from "./phoneBar";

describe("the bars at the bottom of the store", () => {
  it("stay the plain ones until a look is chosen", () => {
    for (const saved of [undefined, null, {}, { mobileToolbar: true }, { toolbar: "floating", buyBar: "card" }, { toolbar: { style: "plain" }, buyBar: { style: "plain" } }]) {
      expect(floatingToolbarOf(saved)).toBeNull();
      expect(buyBarIsCard(saved)).toBe(false);
    }
  });

  it("raise the offers button only with both its name and its link", () => {
    expect(floatingToolbarOf({ toolbar: { style: "floating", offer: { label: " Offers ", href: "/products" } } })).toEqual({ offer: { label: "Offers", href: "/products" } });
    expect(floatingToolbarOf({ toolbar: { style: "floating", offer: { label: "Offers" } } })).toEqual({ offer: null });
  });

  it("link WhatsApp to the floating button's number, else the store's account, never to anything else", () => {
    expect(whatsappHrefOf({ floatingWhatsapp: { phone: "+20 100 759 1211", message: "Hi there" }, social: {} })).toBe("https://wa.me/201007591211?text=Hi%20there");
    expect(whatsappHrefOf({ floatingWhatsapp: { phone: "01007591211", message: "" }, social: {} })).toBe("https://wa.me/201007591211");
    expect(whatsappHrefOf({ floatingWhatsapp: null, social: { whatsapp: "https://wa.me/20100" } })).toBe("https://wa.me/20100");
    expect(whatsappHrefOf({ floatingWhatsapp: { phone: "12", message: "" }, social: { whatsapp: "javascript:alert(1)" } })).toBeNull();
  });
});
