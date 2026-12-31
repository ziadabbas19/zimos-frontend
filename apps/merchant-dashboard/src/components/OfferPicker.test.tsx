import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import type { WorkspaceOfferOption } from "@store-builder/api-client";
import { api } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { OfferPicker } from "./OfferPicker";

const latte: WorkspaceOfferOption = {
  id: "of_1",
  name: "Latte",
  priceAmount: "8000",
  currency: "EGP",
  isDefault: true,
  productId: "p_1",
  productName: "Coffee",
  imageUrl: null,
  lines: [{ variantId: "v_1", quantity: 1 }],
  bumpProblem: "menu_options",
};

it("says why an offer with a required choice can't be picked", async () => {
  api.listWorkspaceOffers.mockResolvedValue([latte]);
  renderWithProviders(<OfferPicker workspaceId="ws_1" value={null} onChange={() => {}} label="The offer" />);
  const option = await screen.findByRole("option", { name: /Latte.*\(has a choice the customer must make\)/ });
  expect(option).toBeDisabled();
});
