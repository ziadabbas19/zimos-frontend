import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Order, Workspace } from "@store-builder/api-client";
import { fake, testWorkspace } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { OrderMetaActions } from "./OrderHeaderTools";

const ORDER = fake<Order>({ id: "o_1", orderNumber: "1043", archivedAt: null, isTest: false });

describe("the order page's tools", () => {
  it("keeps the link and the invoice in the open, and the rest behind Tools", async () => {
    renderWithProviders(<OrderMetaActions order={ORDER} onChanged={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Copy customer link" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Invoice" })).toBeInTheDocument();
    expect(screen.queryByText("Kitchen ticket")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Tools" }));
    expect(await screen.findByRole("menuitem", { name: "Kitchen ticket" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Mark as test" })).toBeInTheDocument();

    // Archiving still asks first, after the menu has closed.
    await userEvent.click(screen.getByRole("menuitem", { name: "Archive" }));
    expect(await screen.findByText("Archive this order?")).toBeInTheDocument();
  });

  it("leaves the kitchen ticket one press away for a store that sells food", async () => {
    renderWithProviders(<OrderMetaActions order={ORDER} onChanged={vi.fn()} />, {
      workspace: { currentWorkspace: fake<Workspace>({ ...testWorkspace, businessType: "food" }) },
    });
    expect(screen.getByRole("button", { name: "Kitchen ticket" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Tools" }));
    expect(await screen.findByRole("menuitem", { name: "Archive" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Kitchen ticket" })).not.toBeInTheDocument();
  });
});
