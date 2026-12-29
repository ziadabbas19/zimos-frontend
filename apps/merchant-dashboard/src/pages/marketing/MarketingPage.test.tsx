import { describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import type { TrackingPixelDto, TrackingPixelPlatformInfo, Workspace } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { MarketingPage } from "./MarketingPage";

vi.mock("@/lib/features", async (original) => ({
  ...(await original<typeof import("@/lib/features")>()),
  CUSTOM_DOMAINS_ENABLED: true,
}));

const workspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile-store" });

const PLATFORMS: TrackingPixelPlatformInfo[] = [
  { name: "meta", capi: true, testEventCode: true, serverMode: "live" },
  { name: "tiktok", capi: true, testEventCode: true, serverMode: "live" },
  { name: "snapchat", capi: true, testEventCode: false, serverMode: "live" },
  { name: "google", capi: true, testEventCode: false, serverMode: "live" },
  { name: "gtm", capi: false, testEventCode: false, serverMode: null },
  { name: "clarity", capi: false, testEventCode: false, serverMode: null },
];

const pixel = fake<TrackingPixelDto>({
  id: "px_1",
  platform: "meta",
  pixelId: "123456789012345",
  label: "Main ad account",
  capiEnabled: false,
  capiSupported: true,
  capiTokenSet: false,
  capiTokenMask: null,
  testEventCode: null,
  scope: { type: "all", ids: [] },
  config: {},
  isActive: true,
  lastSentAt: null,
  lastError: null,
  createdAt: "2026-09-01T09:00:00.000Z",
  updatedAt: "2026-09-01T09:00:00.000Z",
});

/**
 * The pixels, the purchase timing and the event log come through api.request
 * (/tracking-pixels, /settings, /events): answers each "METHOD path" given,
 * the query left out, and leaves anything else pending.
 */
function serve(routes: Record<string, unknown> = {}) {
  const all: Record<string, unknown> = {
    "GET /workspaces/ws_1/tracking-pixels": { pixels: [pixel], platforms: PLATFORMS, limit: 20 },
    "GET /workspaces/ws_1/tracking-pixels/settings": {
      purchaseEventTiming: "on_order",
      options: ["on_order", "on_confirmed", "on_delivered"],
    },
    "GET /workspaces/ws_1/tracking-pixels/events": { events: [], nextCursor: null, keep: 500 },
    ...routes,
  };
  api.request.mockImplementation(((path: string, opts?: { method?: string }) => {
    const key = `${opts?.method ?? "GET"} ${String(path).split("?")[0]}`;
    return key in all ? Promise.resolve(all[key]) : new Promise<never>(() => undefined);
  }) as never);
}

const render = () =>
  renderWithProviders(<MarketingPage />, {
    route: "/marketing",
    workspace: { currentWorkspace: workspace, workspaces: [workspace] },
  });

/** The calls that wrote something (anything but a GET). */
const writes = () => api.request.mock.calls.filter(([, opts]) => opts?.method && opts.method !== "GET");

/** The Platform field is a list with the platforms' icons (components/IconSelect), not a native select. */
async function pickPlatform(user: UserEvent, dialog: HTMLElement, name: string) {
  await user.click(within(dialog).getByRole("combobox", { name: "Platform" }));
  await user.click(screen.getByRole("option", { name }));
}

describe("MarketingPage", () => {
  it("lists the store's pixels with their platform, ID, scope and status", async () => {
    serve();
    render();

    expect(await screen.findByRole("img", { name: "Meta (Facebook & Instagram)" })).toBeInTheDocument();
    expect(screen.getByText("123456789012345")).toBeInTheDocument();
    expect(screen.getByText("Main ad account")).toBeInTheDocument();
    expect(screen.getByText("Whole store")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add pixel" })).toBeEnabled();
    expect(await screen.findByText("When to report a purchase")).toBeInTheDocument();
    // No pixel sends server events: there is no server log to show.
    expect(screen.queryByText("Server event log")).not.toBeInTheDocument();
  });

  it("shows the server event log once a pixel sends server events", async () => {
    serve({ "GET /workspaces/ws_1/tracking-pixels": { pixels: [{ ...pixel, capiEnabled: true }], platforms: PLATFORMS, limit: 20 } });
    render();

    expect(await screen.findByText("No server events yet")).toBeInTheDocument();
  });

  it("starts a store with no pixel on its platforms: one press opens that platform's form, which doesn't ask for it again", async () => {
    serve({
      "GET /workspaces/ws_1/tracking-pixels": { pixels: [], platforms: PLATFORMS, limit: 20 },
      "POST /workspaces/ws_1/tracking-pixels": { pixel: { ...pixel, id: "px_2", platform: "tiktok" } },
    });
    const { user } = render();

    expect(await screen.findByText("Where do you advertise?")).toBeInTheDocument();
    // Nothing to time or log before the first pixel.
    expect(screen.queryByText("When to report a purchase")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Connect TikTok" }));
    const dialog = await screen.findByRole("dialog", { name: "Connect TikTok" });
    expect(within(dialog).queryByRole("combobox", { name: "Platform" })).not.toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/Pixel \/ tag ID/), "C4ABCDEF1234567890");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Pixel added. It is live on your store now.")).toBeInTheDocument();
    expect(writes()[0]?.[1]?.body).toMatchObject({ platform: "tiktok", pixelId: "C4ABCDEF1234567890" });
  });

  it("takes Enter for Save, not for Add another pixel", async () => {
    serve({ "GET /workspaces/ws_1/tracking-pixels": { pixels: [], platforms: PLATFORMS, limit: 20 } });
    const { user } = render();
    await user.click(await screen.findByRole("button", { name: "Connect TikTok" }));
    const dialog = await screen.findByRole("dialog", { name: "Connect TikTok" });
    // Enter presses the form's first submit button, wherever it stands on the page (jsdom does not).
    const { form } = within(dialog).getByRole<HTMLButtonElement>("button", { name: "Save" });
    const submits = Array.from(form!.elements).filter((el) => (el as HTMLButtonElement).type === "submit");
    expect(submits.map((el) => el.textContent)).toEqual(["Save"]);
  });

  it("draws each platform's icon in the table and in the Platform list", async () => {
    serve();
    const { user } = render();

    const row = (await screen.findByRole("img", { name: "Meta (Facebook & Instagram)" })).closest("tr") as HTMLElement;
    // The logo stands for the name.
    expect(row).not.toHaveTextContent("Meta (Facebook & Instagram)");

    await user.click(screen.getByRole("button", { name: "Add pixel" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a pixel" });
    const field = within(dialog).getByRole("combobox", { name: "Platform" });
    // The chosen platform's icon is on the field itself.
    expect(field).toHaveTextContent("Meta (Facebook & Instagram)");
    expect(field.querySelector('[data-platform-icon="meta"]')).not.toBeNull();

    await user.click(field);
    const list = screen.getByRole("listbox", { name: "Platform" });
    const names = ["Meta (Facebook & Instagram)", "TikTok", "Snapchat", "Google (GA4 / Ads)", "Google Tag Manager", "Microsoft Clarity"];
    expect(within(list).getAllByRole("option")).toHaveLength(names.length);
    for (const name of names) {
      expect(within(list).getByRole("option", { name }).querySelector("[data-platform-icon]")).not.toBeNull();
    }
    // Its own mark, not a letter.
    expect(within(list).getByRole("option", { name: "Microsoft Clarity" }).querySelector('[data-mark="brand"] svg')).not.toBeNull();
  });

  it("adds a pixel for another platform, for the whole store", async () => {
    serve({ "POST /workspaces/ws_1/tracking-pixels": { pixel: { ...pixel, id: "px_2", platform: "tiktok" } } });
    const { user } = render();

    await user.click(await screen.findByRole("button", { name: "Add pixel" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a pixel" });
    await pickPlatform(user, dialog, "TikTok");
    await user.type(within(dialog).getByLabelText(/Pixel \/ tag ID/), "C4ABCDEF1234567890");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(api.request).toHaveBeenCalledWith("/workspaces/ws_1/tracking-pixels", {
      method: "POST",
      body: {
        platform: "tiktok",
        pixelId: "C4ABCDEF1234567890",
        label: null,
        capiEnabled: false,
        testEventCode: null,
        scope: { type: "all", ids: [] },
      },
    });
    expect(await screen.findByText("Pixel added. It is live on your store now.")).toBeInTheDocument();
  });

  it("refuses to save an ID the platform would reject", async () => {
    serve();
    const { user } = render();

    await user.click(await screen.findByRole("button", { name: "Add pixel" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a pixel" });
    await pickPlatform(user, dialog, "TikTok");
    await user.type(within(dialog).getByLabelText(/Pixel \/ tag ID/), "nope");

    expect(within(dialog).getByText("That doesn't look like a valid ID for this platform.")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
    expect(writes()).toHaveLength(0);
  });

  it("says the ID is missing when Save is pressed on an empty form, instead of a Save that does nothing", async () => {
    serve();
    const { user } = render();

    await user.click(await screen.findByRole("button", { name: "Add pixel" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a pixel" });
    const idBox = within(dialog).getByLabelText(/Pixel \/ tag ID/);
    // The example reads as one, not as an ID already typed in.
    expect(idBox).toHaveAttribute("placeholder", "e.g. 123456789012345");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(within(dialog).getByText("Paste the pixel ID first.")).toBeInTheDocument();
    expect(writes()).toHaveLength(0);
  });

  it("adds several pixels of one platform together, each with its name", async () => {
    serve({ "POST /workspaces/ws_1/tracking-pixels/bulk": { pixels: [pixel, pixel] } });
    const { user } = render();

    await user.click(await screen.findByRole("button", { name: "Add pixel" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a pixel" });
    await user.type(within(dialog).getByLabelText("Name"), "Cairo account");
    await user.type(within(dialog).getByLabelText(/Pixel \/ tag ID/), "222222222222222");
    await user.click(within(dialog).getByRole("button", { name: "Add another pixel" }));
    const second = within(dialog).getByRole("group", { name: "Pixel 2" });
    await user.type(within(second).getByLabelText("Name"), "Gulf account");
    await user.type(within(second).getByLabelText(/Pixel \/ tag ID/), "333333333333333");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Pixels added: 2. They are live on your store now.")).toBeInTheDocument();
    expect(writes()).toHaveLength(1);
    expect((writes()[0]?.[1]?.body as { pixels: unknown[] }).pixels).toMatchObject([
      { platform: "meta", pixelId: "222222222222222", label: "Cairo account" },
      { platform: "meta", pixelId: "333333333333333", label: "Gulf account" },
    ]);
  });

  it("makes a pixel of each line of a pasted list, and says which the store already has", async () => {
    serve();
    const { user } = render();

    await user.click(await screen.findByRole("button", { name: "Add pixel" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a pixel" });
    await user.click(within(dialog).getByLabelText(/Pixel \/ tag ID/));
    await user.paste("Cairo account: 222222222222222\n123456789012345\n333333333333333");

    expect(within(dialog).getAllByLabelText(/Pixel \/ tag ID/).map((box) => (box as HTMLInputElement).value)).toEqual(["222222222222222", "123456789012345", "333333333333333"]);
    expect(within(dialog).getAllByLabelText("Name")[0]).toHaveValue("Cairo account");
    expect(within(within(dialog).getByRole("group", { name: "Pixel 2" })).getByText("This pixel is already added.")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
    await user.click(within(dialog).getByRole("button", { name: "Remove pixel 2" }));
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeEnabled();
  });

  it("uses the first pixel's token for the others, but the one with its own", async () => {
    serve({ "POST /workspaces/ws_1/tracking-pixels/bulk": { pixels: [pixel, pixel, pixel] } });
    const { user } = render();

    await user.click(await screen.findByRole("button", { name: "Add pixel" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a pixel" });
    await user.click(within(dialog).getByLabelText(/Pixel \/ tag ID/));
    await user.paste("222222222222222, 333333333333333, 444444444444444");
    await user.click(within(dialog).getByRole("checkbox", { name: /Conversions API/ }));
    await user.type(within(dialog).getByLabelText("Access token"), "shared-token-1234567890");
    await user.type(within(within(dialog).getByRole("group", { name: "Pixel 3" })).getByLabelText("Its access token"), "own-token-1234567890");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Pixels added: 3. They are live on your store now.")).toBeInTheDocument();
    expect((writes()[0]?.[1]?.body as { pixels: { capiToken: string }[] }).pixels.map((p) => p.capiToken)).toEqual(["shared-token-1234567890", "shared-token-1234567890", "own-token-1234567890"]);
  });

  it("filters a long list by platform", async () => {
    const many = ["meta", "tiktok", "meta", "meta", "tiktok", "meta"].map((platform, i) => ({ ...pixel, id: `px_${i}`, platform, pixelId: `10000000000${i}`, label: `Account ${i}` }));
    serve({ "GET /workspaces/ws_1/tracking-pixels": { pixels: many, platforms: PLATFORMS, limit: 200 } });
    const { user } = render();

    await user.click(await screen.findByRole("button", { name: "TikTok (2)" }));
    expect(screen.getAllByText(/^Account \d$/).map((el) => el.textContent)).toEqual(["Account 1", "Account 4"]);
  });

  it("saves a change to an existing pixel", async () => {
    serve({ "PATCH /workspaces/ws_1/tracking-pixels/px_1": { pixel: { ...pixel, label: "Spring campaign" } } });
    const { user } = render();

    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit Meta (Facebook & Instagram)" });
    // The platform of a saved pixel is fixed.
    expect(within(dialog).queryByRole("combobox", { name: "Platform" })).not.toBeInTheDocument();
    const name = within(dialog).getByLabelText("Name");
    await user.clear(name);
    await user.type(name, "Spring campaign");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(api.request).toHaveBeenCalledWith("/workspaces/ws_1/tracking-pixels/px_1", {
      method: "PATCH",
      body: {
        pixelId: "123456789012345",
        label: "Spring campaign",
        capiEnabled: false,
        testEventCode: null,
        scope: { type: "all", ids: [] },
      },
    });
    expect(await screen.findByText("Pixel saved.")).toBeInTheDocument();
  });

  it("builds the link on the store's own domain once that is live", async () => {
    const domain = { id: "d1", hostname: "www.nile.store", status: "active", isPrimary: true, sslStatus: "issued" };
    serve({ "GET /workspaces/ws_1/domains/overview": { domains: [domain], cnameTarget: "x", certificateProvider: null } });
    render();
    expect(await screen.findByText("https://www.nile.store?utm_source=facebook&utm_medium=paid_social")).toBeInTheDocument();
  });

  it("builds a tracked store link from the UTM fields", async () => {
    serve();
    const { user } = render();

    await user.type(await screen.findByRole("textbox", { name: "Campaign name" }), "eid");

    expect(
      screen.getByText(
        "https://nile-store.zimos.co?utm_source=facebook&utm_medium=paid_social&utm_campaign=eid"
      )
    ).toBeInTheDocument();

    // Where the ad runs fills the source and the medium; "Other" opens both fields, empty.
    await user.click(screen.getByRole("button", { name: /Google/ }));
    expect(screen.getByText("https://nile-store.zimos.co?utm_source=google&utm_medium=cpc&utm_campaign=eid")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Source (utm_source)" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Other" }));
    expect(screen.getByRole("textbox", { name: "Source (utm_source)" })).toHaveValue("");
  });
});
