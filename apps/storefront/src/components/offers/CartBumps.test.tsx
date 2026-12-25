import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";

// The add-ons of the cart's products: each product is asked once, a change to
// the cart asks for the new product alone, and a refusal is asked again.

const asked = vi.fn();
vi.mock("@store-builder/api-client", async (original) => ({
  ...(await original<typeof import("@store-builder/api-client")>()),
  storefrontProductBumps: (_client: unknown, _workspaceId: string, id: string) => asked(id),
}));

const { useCartBumps } = await import("./CartBumps");
const client = {} as never;

beforeEach(() => asked.mockReset().mockResolvedValue([]));
afterEach(cleanup);

it("asks for a product once, whatever else the cart gains or loses", async () => {
  const { result, rerender } = renderHook(({ ids }) => useCartBumps(client, "ws1", ids), { initialProps: { ids: ["a"] } });
  await waitFor(() => expect(asked).toHaveBeenCalledTimes(1));
  rerender({ ids: ["a", "b"] });
  await waitFor(() => expect(asked).toHaveBeenCalledTimes(2));
  rerender({ ids: ["b"] });
  rerender({ ids: ["b", "a"] });
  await act(async () => {});
  expect(asked.mock.calls.map(([id]) => id)).toEqual(["a", "b"]);

  // A refused order asks again: what is offered may have changed.
  act(() => result.current.reset());
  await waitFor(() => expect(asked).toHaveBeenCalledTimes(4));
});

it("does not keep a refusal", async () => {
  asked.mockRejectedValueOnce(new Error("down"));
  const { rerender } = renderHook(({ ids }) => useCartBumps(client, "ws1", ids), { initialProps: { ids: ["a"] } });
  await waitFor(() => expect(asked).toHaveBeenCalledTimes(1));
  await act(async () => {});
  rerender({ ids: ["a", "b"] });
  await waitFor(() => expect(asked.mock.calls.map(([id]) => id)).toEqual(["a", "a", "b"]));
});
