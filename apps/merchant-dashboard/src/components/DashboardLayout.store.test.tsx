import { useState } from "react";
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { DashboardLayout } from "./DashboardLayout";
import { renderWithProviders } from "@/test/renderWithProviders";
import { testWorkspace, workspaceMock } from "@/test/mocks";

/** The frame around a page with a field, and a way to do what the store menu does: change the current store. */
function Frame() {
  const [, setTurn] = useState(0);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          workspaceMock.currentWorkspace = { ...testWorkspace, id: "ws_2", name: "Delta Store" };
          setTurn((n) => n + 1);
        }}
      >
        to Delta
      </button>
      <button type="button" onClick={() => setTurn((n) => n + 1)}>
        same store again
      </button>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/orders/new" element={<input aria-label="Customer name" />} />
        </Route>
      </Routes>
    </>
  );
}

describe("switching store with a page open", () => {
  it("starts the page over, so nothing typed for one store is saved into the other", async () => {
    const { user } = renderWithProviders(<Frame />, { route: "/orders/new" });
    await user.type(screen.getByLabelText("Customer name"), "Mona");

    await user.click(screen.getByRole("button", { name: "to Delta" }));
    expect(screen.getByLabelText("Customer name")).toHaveValue("");
  });

  it("leaves the page alone while the store stays the same", async () => {
    const { user } = renderWithProviders(<Frame />, { route: "/orders/new" });
    await user.type(screen.getByLabelText("Customer name"), "Mona");

    await user.click(screen.getByRole("button", { name: "same store again" }));
    expect(screen.getByLabelText("Customer name")).toHaveValue("Mona");
  });
});
