import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ConfirmationQueueCounts } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { refreshWorkCounts, useWorkCounts } from "./workCounts";

// The counts beside the menu: a change asks again for its own counts alone, and
// one made while they are being read is read once more, never left out.

const due = (pendingDue: number) => fake<ConfirmationQueueCounts>({ pendingDue });
let n = 0;
let workspaceId = "";
const reads = { unread: 0, reviews: 0 };
beforeEach(() => {
  // A store of its own for each test: the counts are kept for the whole shell.
  workspaceId = `ws_counts_${(n += 1)}`;
  Object.assign(reads, { unread: 0, reviews: 0 });
  api.getConfirmationQueueCounts.mockReset().mockResolvedValue(due(3));
  api.getOrderPipeline.mockReset().mockResolvedValue(fake({ stages: { ready_to_ship: 5 } }));
  api.request.mockImplementation((async (path: string) => {
    if (path.includes("/inbox/conversations")) {
      reads.unread += 1;
      return { conversations: [], counts: { open: 1, mine: 0, unread: 2 } };
    }
    if (path.includes("/reviews")) {
      reads.reviews += 1;
      return { summary: { pending: 4 }, counts: { pending: 4 }, pending: 4 };
    }
    throw new Error(path);
  }) as never);
});

describe("the work counts", () => {
  it("are read once each, and an order that moved reads the orders' again alone", async () => {
    const { result } = renderHook(() => useWorkCounts(workspaceId));
    await waitFor(() => expect(result.current).toMatchObject({ toConfirm: 3, toShip: 5, unread: 2 }));
    expect([api.getConfirmationQueueCounts.mock.calls.length, reads.unread, reads.reviews]).toEqual([1, 1, 1]);

    api.getConfirmationQueueCounts.mockResolvedValue(due(2));
    act(() => refreshWorkCounts("orders"));
    await waitFor(() => expect(result.current.toConfirm).toBe(2));
    expect(api.getOrderPipeline).toHaveBeenCalledTimes(2);
    expect([reads.unread, reads.reviews]).toEqual([1, 1]);
  });

  it("a change made while they are being read is read once more, however many there were", async () => {
    let answer!: (value: ConfirmationQueueCounts) => void;
    api.getConfirmationQueueCounts.mockReset();
    api.getConfirmationQueueCounts.mockReturnValueOnce(new Promise((resolve) => (answer = resolve))).mockResolvedValue(due(1));
    const { result } = renderHook(() => useWorkCounts(workspaceId));
    act(() => {
      refreshWorkCounts("orders");
      refreshWorkCounts("orders");
    });
    expect(api.getConfirmationQueueCounts).toHaveBeenCalledTimes(1);
    await act(async () => answer(due(3)));
    await waitFor(() => expect(result.current.toConfirm).toBe(1));
    expect(api.getConfirmationQueueCounts).toHaveBeenCalledTimes(2);
  });

  it("a count this member may not read is not asked for", async () => {
    // An order operator: orders, but neither the inbox nor the reviews.
    const { result } = renderHook(() => useWorkCounts(workspaceId, ["orders.view", "orders.manage"]));
    await waitFor(() => expect(result.current).toEqual({ toConfirm: 3, toShip: 5, unread: null, reviews: null }));
    expect([reads.unread, reads.reviews]).toEqual([0, 0]);
  });

  it("one that fails shows no number, and the others stand", async () => {
    api.getOrderPipeline.mockRejectedValue(new Error("down"));
    const { result } = renderHook(() => useWorkCounts(workspaceId));
    await waitFor(() => expect(result.current).toMatchObject({ toConfirm: 3, toShip: null, unread: 2 }));
  });
});
