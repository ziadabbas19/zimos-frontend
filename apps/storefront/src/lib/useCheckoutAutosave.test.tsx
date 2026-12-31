import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import type { ApiClient, CartLine } from "@store-builder/api-client";
import { lineAsAdded } from "./recoveredLines";
import { emptyOrderFormFor } from "./storeCountry";
import { useCheckoutAutosave } from "./useCheckoutAutosave";

vi.mock("./botGuard", () => ({ botGuardAutosaveFields: async () => ({}) }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("saves a line with its choices, its answers and its combo, so a recovery link brings it back whole", async () => {
  const captureCheckoutSession = vi.fn<(shop: string, payload: { items: unknown }) => Promise<{ id: string }>>(async () => ({ id: "s1" }));
  const lines = [
    { variantId: "v1", offerId: null, quantity: 2, options: [{ groupId: "size", name: "Size", choices: [{ choiceId: "large", name: "Large", priceAmount: 500 }] }], customizations: [{ fieldId: "name", label: "Name", value: "Sara" }] },
    { variantId: "v2", offerId: "o2", quantity: 1, comboId: "c1", comboSelection: [{ itemId: "i1", variantId: "v3" }] },
    { variantId: "v4", offerId: null, quantity: 1 },
  ] as unknown as CartLine[];
  renderHook(() =>
    useCheckoutAutosave({ client: { captureCheckoutSession } as unknown as ApiClient, workspaceId: "shop", values: { ...emptyOrderFormFor("EG"), fullName: "Salma" }, lines: lines.map(lineAsAdded) })
  );
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(captureCheckoutSession.mock.calls[0][1].items).toEqual([
    { variantId: "v1", quantity: 2, options: [{ groupId: "size", choiceIds: ["large"] }], customizations: { name: "Sara" } },
    { variantId: "v2", offerId: "o2", quantity: 1, comboId: "c1", comboSelection: [{ itemId: "i1", variantId: "v3" }] },
    { variantId: "v4", quantity: 1 },
  ]);
});

it("leaves out a choice the cart did not name, so the server does not refuse the whole save", () => {
  const line = { variantId: "v1", offerId: null, quantity: 1, options: [{ groupId: "size", name: "Size", choices: [{ name: "Large" }] }, { groupId: "extras", name: "Extras", choices: [{ choiceId: "olives", name: "Olives" }, { name: "Cheese" }] }] } as unknown as CartLine;
  expect(lineAsAdded(line).options).toEqual([{ groupId: "extras", choiceIds: ["olives"] }]);
});
