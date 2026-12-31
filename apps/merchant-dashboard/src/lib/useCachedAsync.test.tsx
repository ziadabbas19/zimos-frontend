import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { endSession } from "./requestCache";
import { invalidateCached, useCachedAsync } from "./useCachedAsync";

beforeEach(() => invalidateCached(""));

function renderList(load: (store: string) => Promise<string>, store = "a") {
  return renderHook(({ id }) => useCachedAsync(`list:${id}`, () => load(id), [id]), { initialProps: { id: store } });
}

describe("useCachedAsync", () => {
  it("never shows one key's answer under another whose own read failed", async () => {
    const load = vi.fn(async (id: string) => {
      if (id === "b") throw new Error("down");
      return `rows of ${id}`;
    });
    const { result, rerender } = renderList(load);
    await waitFor(() => expect(result.current.data).toBe("rows of a"));

    rerender({ id: "b" });
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
    expect(result.current.data).toBeNull();
  });

  it("keeps what is on screen while the same key is read again", async () => {
    let fail = false;
    const { result } = renderList(async (id) => {
      if (fail) throw new Error("down");
      return `rows of ${id}`;
    });
    await waitFor(() => expect(result.current.data).toBe("rows of a"));

    fail = true;
    await act(() => result.current.refresh({ silent: true }));
    expect(result.current.data).toBe("rows of a");
  });

  it("starts from nothing for the next account on the device", async () => {
    const first = renderList(async () => "the first account's rows");
    await waitFor(() => expect(first.result.current.data).toBe("the first account's rows"));
    first.unmount();

    act(() => endSession());
    const second = renderList(() => new Promise(() => undefined));
    expect(second.result.current.data).toBeNull();
    expect(second.result.current.loading).toBe(true);
  });
});
