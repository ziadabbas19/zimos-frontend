import { expect, it } from "vitest";
import { getDictionary } from "./i18n";
import { FIELD_ORDER, validateOrderForm } from "./orderForm";
import { emptyOrderFormFor } from "./storeCountry";

it("a missing delivery area is among the errors a form stops for, first, where the form asks for it", () => {
  const errors = validateOrderForm(emptyOrderFormFor("EG"), getDictionary("en"), { email: "optional", postal_code: "hidden", notes: "optional" }, { requireZone: true });
  expect(errors.deliveryZoneId).toBeTruthy();
  expect(FIELD_ORDER.filter((field) => errors[field])[0]).toBe("deliveryZoneId");
});
