import { expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { testWorkspace } from "@/test/mocks";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { CouriersSection } from "./CouriersSection";

it("asks before a courier is deleted", async () => {
  const calls = fakeBackend({
    "GET /couriers": { couriers: [{ id: "c1", name: "Samy", phone: null, active: true }] },
    "GET /couriers/legacy-names": { names: [] },
    "DELETE /couriers/c1": null,
  });
  const { user } = renderWithProviders(<CouriersSection />, { route: "/shipping", workspace: { currentWorkspace: { ...testWorkspace, role: "owner" } } });

  await user.click(await screen.findByRole("button", { name: "Delete" }));
  const dialog = await screen.findByRole("dialog", { name: "Delete “Samy”?" });
  expect(callsTo(calls, "DELETE", "/couriers/c1")).toHaveLength(0);
  await user.click(within(dialog).getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(callsTo(calls, "DELETE", "/couriers/c1")).toHaveLength(1));
});
