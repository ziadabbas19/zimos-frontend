import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { StoreContextProvider } from "@/lib/StoreContext";
import type { Locale } from "@/lib/i18n";
import { ConfirmationHeading } from "./OrderConfirmation";

/* The thank-you page's notice of the confirmation call: one sentence, with the shopper's number inside it. */

function notice(locale: Locale, phone: string | null) {
  render(
    <StoreContextProvider locale={locale} store={null}>
      <ConfirmationHeading orderNumber={null} phone={phone} />
    </StoreContextProvider>
  );
  const line = document.querySelector("p")!;
  return { text: line.textContent, number: line.querySelector("bdi") };
}

afterEach(cleanup);

describe("the notice of the confirmation call", () => {
  it("says the number inside its sentence", () => {
    const ar = notice("ar", "01012345678");
    expect(ar.text).toBe("سنتصل بك على الرقم 01012345678 أو نراسلك على واتساب لتأكيد الطلب قبل الشحن.");
    expect(ar.number?.getAttribute("dir")).toBe("ltr");
    cleanup();
    expect(notice("en", "01012345678").text).toBe("We'll call or WhatsApp you on 01012345678 to confirm your order before shipping.");
    cleanup();
    expect(notice("fr", "01012345678").text).toBe("Nous vous appellerons ou vous écrirons sur WhatsApp au 01012345678 pour confirmer avant l'expédition.");
  });

  it("stays whole on a device that does not know the number", () => {
    expect(notice("ar", null).text).toBe("سنتصل بك أو نراسلك على واتساب لتأكيد الطلب قبل الشحن.");
    cleanup();
    expect(notice("en", null).text).toBe("We'll call or WhatsApp you to confirm your order before shipping.");
  });
});
