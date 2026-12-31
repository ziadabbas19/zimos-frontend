import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { Workspace } from "@store-builder/api-client";
import { api, fake, workspaceMock, type ListedWorkspace } from "@/test/mocks";
import { callsTo, fakeBackend, type FakeCall } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { StoreInfoTab } from "./StoreInfoTab";

/** Contact and social links: two settings of the API's behind one Save. */
function setup(settings: Record<string, unknown> = {}) {
  workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", role: "owner", settings });
  let stored = settings;
  api.listWorkspaces.mockImplementation(async () => [fake<ListedWorkspace>({ id: "ws_1", settings: stored })]);
  const calls = fakeBackend({
    "PATCH /workspaces/ws_1": (call: FakeCall) => {
      stored = { ...stored, ...(call.body as { settings: Record<string, unknown> }).settings };
      return { workspace: { id: "ws_1", name: "Nile Store", settings: stored } };
    },
  });
  const sent = () => callsTo(calls, "PATCH", "/workspaces/ws_1").map((call) => (call.body as { settings: Record<string, Record<string, unknown>> }).settings);
  const elsewhere = (change: Record<string, unknown>) => {
    stored = { ...stored, ...change };
  };
  return { ...renderWithProviders(<StoreInfoTab />), sent, elsewhere };
}

const save = () => screen.getByRole("button", { name: "Save changes" });

describe("StoreInfoTab", () => {
  it("sends a page's name and a local number as the links that open", async () => {
    const { user, sent } = setup();
    await user.type(screen.getByLabelText("Instagram"), "@nile.store");
    await user.click(screen.getByRole("checkbox", { name: "Show the button" }));
    await user.type(screen.getByLabelText("WhatsApp number"), "010 1234 5678");
    await user.click(save());
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0].social_links.instagram).toBe("https://www.instagram.com/nile.store");
    expect(sent()[0].floating_whatsapp).toEqual({ enabled: true, phone: "201012345678", message: null });
    // Nothing else of the store's was touched, so it is not sent.
    expect(sent()[0]).not.toHaveProperty("store_info");
  });

  it("puts only what was changed here on what another tab saved since", async () => {
    const { user, sent, elsewhere } = setup({ general: { country: "EG" }, store_info: { enabled: true, phone: "0223456789" } });
    elsewhere({
      general: { country: "SA", hide_platform_branding: true },
      floating_whatsapp: { enabled: true, phone: "201012345678", message: null },
      store_info: { enabled: true, phone: "0223456789", address: "12 Tahrir St" },
    });
    await user.type(screen.getByLabelText("Instagram"), "@nile.store");
    await user.type(screen.getByLabelText("Store email"), "hi@nile.store");
    await user.click(save());
    await waitFor(() => expect(sent()).toHaveLength(2));
    const body = Object.assign({}, ...sent());
    expect(body.social_links.instagram).toBe("https://www.instagram.com/nile.store");
    expect(body.floating_whatsapp).toEqual({ enabled: true, phone: "201012345678", message: null });
    expect(body.general).toMatchObject({ country: "SA", hide_platform_branding: true });
    expect(body.store_info).toMatchObject({ email: "hi@nile.store", address: "12 Tahrir St" });
    expect(screen.getByLabelText("Company address")).toHaveValue("12 Tahrir St");
  });

  it("saves nothing when the store can't be read first", async () => {
    const { user, sent } = setup();
    api.listWorkspaces.mockRejectedValue(new Error("offline"));
    await user.type(screen.getByLabelText("Store email"), "hi@nile.store");
    await user.click(save());
    expect(await screen.findByRole("alert")).toHaveTextContent("nothing was saved");
    expect(sent()).toHaveLength(0);
    expect(screen.getByLabelText("Store email")).toHaveValue("hi@nile.store");
  });

  it("says which field is wrong and sends nothing", async () => {
    const { user, sent } = setup();
    await user.type(screen.getByLabelText("Store phone"), "0223456789");
    await user.type(screen.getByLabelText("Facebook"), "my page");
    await user.click(screen.getByRole("checkbox", { name: "Show the button" }));
    await user.click(save());
    expect(await screen.findByText("Write the page's link, or its name.")).toBeInTheDocument();
    expect(screen.getByText("Write the number the button opens.")).toBeInTheDocument();
    expect(sent()).toEqual([]);

    await user.clear(screen.getByLabelText("Facebook"));
    await user.click(screen.getByRole("checkbox", { name: "Show the button" }));
    await user.click(save());
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0].store_info.phone).toBe("0223456789");
  });

  it("says that details written while they are hidden are not seen", async () => {
    const { user } = setup();
    expect(screen.queryByText(/Shoppers don't see these yet/)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Store phone"), "0223456789");
    expect(screen.getByText(/Shoppers don't see these yet/)).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Show store details in the store" }));
    expect(screen.queryByText(/Shoppers don't see these yet/)).not.toBeInTheDocument();
  });

  it("does not hold the save for a half-written number of a button that is off", async () => {
    const { user, sent } = setup({ floating_whatsapp: { enabled: true, phone: "0101", message: "" } });
    await user.click(screen.getByRole("checkbox", { name: "Show the button" }));
    await user.click(save());
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0].floating_whatsapp).toEqual({ enabled: false, phone: null, message: null });
    expect(workspaceMock.applySavedWorkspace).toHaveBeenCalled();
  });
});
