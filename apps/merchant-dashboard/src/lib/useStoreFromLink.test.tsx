import { expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useStoreFromLink } from "./useStoreFromLink";

const store = vi.hoisted(() => ({ current: "w1", selectWorkspace: vi.fn() }));
vi.mock("@/context/WorkspaceContext", () => ({
  useWorkspace: () => ({ workspaces: [{ id: "w1" }, { id: "w2" }], currentWorkspace: { id: store.current }, selectWorkspace: store.selectWorkspace }),
}));

it("opens the store the link names once, and leaves the one picked after it", () => {
  const { rerender } = renderHook(() => useStoreFromLink(), {
    wrapper: ({ children }) => <MemoryRouter initialEntries={["/orders?workspace=w2"]}>{children}</MemoryRouter>,
  });
  expect(store.selectWorkspace.mock.calls).toEqual([["w2"]]);
  store.current = "w2";
  rerender();
  store.current = "w1";
  rerender();
  expect(store.selectWorkspace).toHaveBeenCalledTimes(1);
});
