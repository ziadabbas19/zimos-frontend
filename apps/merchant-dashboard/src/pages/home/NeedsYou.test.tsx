import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { Workspace } from "@store-builder/api-client";
import { useWorkCounts } from "@/lib/workCounts";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { NeedsYou } from "./NeedsYou";

/** The panel under a shell, which is what reads the counts. */
function Page({ store }: { store: string }) {
  useWorkCounts(store);
  return <NeedsYou />;
}

function open(id: string) {
  renderWithProviders(<Page store={id} />, { route: "/", workspace: { currentWorkspace: fake<Workspace>({ id, name: "Nile Store", role: "owner" }) } });
}

describe("NeedsYou", () => {
  it("shows the work waiting, each tile at its own page, and lights the calls due", async () => {
    api.getConfirmationQueueCounts.mockResolvedValue(fake({ pendingDue: 4 }));
    api.getOrderPipeline.mockResolvedValue(fake({ stages: { ready_to_ship: 0 } }));
    api.request.mockRejectedValue(new Error("403"));
    open("ws_needs_1");

    const panel = await screen.findByRole("region", { name: "Needs you now" });
    const confirm = await within(panel).findByRole("link", { name: /Orders to confirm/ });
    expect(confirm).toHaveTextContent("4");
    expect(confirm).toHaveAttribute("href", "/confirmation-queue");
    expect(confirm).toHaveAttribute("data-hot");
    // Nothing to ship is said in words, and not lit.
    const ship = within(panel).getByRole("link", { name: /Orders to ship/ });
    expect(ship).toHaveAttribute("href", "/orders?stage=ready_to_ship");
    expect(ship).toHaveTextContent("Nothing waiting");
    expect(ship).not.toHaveAttribute("data-hot");
    // The inbox and the reviews were refused: no tile, rather than a zero.
    expect(within(panel).queryByText("Unread messages")).not.toBeInTheDocument();
  });

  it("says in one line that nothing waits, rather than four zeros", async () => {
    api.getConfirmationQueueCounts.mockResolvedValue(fake({ pendingDue: 0 }));
    api.getOrderPipeline.mockResolvedValue(fake({ stages: { ready_to_ship: 0 } }));
    api.request.mockResolvedValue({ counts: { unread: 0, pending: 0 } } as never);
    open("ws_needs_3");
    expect(await screen.findByText("No orders are waiting for you.")).toBeInTheDocument();
    expect(screen.queryByText("Orders to confirm")).not.toBeInTheDocument();
  });

  it("is not there for a role that may read none of the counts", async () => {
    const refused = new Error("403");
    api.getConfirmationQueueCounts.mockRejectedValue(refused);
    api.getOrderPipeline.mockRejectedValue(refused);
    api.request.mockRejectedValue(refused);
    open("ws_needs_2");
    await waitFor(() => expect(api.getOrderPipeline).toHaveBeenCalled());
    expect(screen.queryByRole("region", { name: "Needs you now" })).not.toBeInTheDocument();
  });
});
