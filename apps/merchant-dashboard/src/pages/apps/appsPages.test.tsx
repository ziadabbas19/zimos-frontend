import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Workspace } from "@store-builder/api-client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { forgetInstalledApps } from "@/lib/installedApps";
import { invalidateCached } from "@/lib/useCachedAsync";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { fake, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SYSTEM_ROLE_PERMISSIONS } from "@/test/systemRoles";
import { AppsPage } from "./AppsPage";

vi.mock("@/lib/features", async (original) => ({ ...(await original<object>()), APPS_ENABLED: true, BLOG_ENABLED: true, LOYALTY_ENABLED: true }));

const CONNECTIONS = {
  connections: { "courier:bosta": "connected", "pixel:meta": "attention", "webhook:zapier": "paused" },
  couriers: [
    { code: "bosta", name: "Bosta" },
    { code: "mylerz", name: "Mylerz" },
  ],
  gateways: [{ code: "paymob", name: "Paymob" }],
};

/** The server's side of the library: what is removed, and the change of it. */
function serve(removed: string[] = [], more: Record<string, unknown> = {}) {
  let gone = removed;
  return fakeBackend({
    "GET /apps": () => ({ apps: { removed: gone } }),
    "GET /apps/connections": CONNECTIONS,
    ...Object.fromEntries(
      ["blog", "loyalty"].map((id) => [
        `PUT /apps/${id}`,
        ({ body }: { body?: unknown }) => {
          const { installed } = body as { installed: boolean };
          gone = installed ? gone.filter((one) => one !== id) : [...gone, id];
          return { apps: { removed: gone }, stopped: id === "loyalty" && !installed };
        },
      ])
    ),
    ...more,
  });
}

function signIn(role: keyof typeof SYSTEM_ROLE_PERMISSIONS) {
  workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role, permissions: SYSTEM_ROLE_PERMISSIONS[role] });
  workspaceMock.workspaces = [workspaceMock.currentWorkspace];
}

beforeEach(() => {
  forgetInstalledApps();
  invalidateCached("apps:");
  localStorage.clear();
  signIn("owner");
});

const cardOf = (name: string) => screen.getByRole("link", { name }).closest<HTMLElement>("[data-slot=app-card]")!;

describe("the app library", () => {
  it("shows the apps by section, each with where it stands", async () => {
    serve();
    renderWithProviders(<AppsPage />, { route: "/apps" });
    const shipping = await screen.findByRole("region", { name: /^Shipping companies/ });
    expect(within(shipping).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/apps/courier-bosta", "/apps/courier-mylerz", "/apps/other-courier", "/apps/own-couriers"]);
    // InstaPay and the wallets are known by their own marks.
    expect(cardOf("InstaPay").querySelectorAll("[data-slot=app-mark] img")).toHaveLength(1);
    expect(cardOf("Mobile wallets").querySelectorAll("[data-slot=app-mark] img")).toHaveLength(3);
    expect(cardOf("Bosta")).toHaveTextContent("Connected");
    expect(cardOf("Mylerz")).toHaveTextContent("Connect");
    expect(cardOf("Meta (Facebook & Instagram)")).toHaveTextContent("Needs a look");
    expect(cardOf("Zapier")).toHaveTextContent("Paused");
    expect(cardOf("Blog")).toHaveTextContent("Installed");
    expect(screen.getByRole("region", { name: /^Sheets/ })).toHaveTextContent("Google Sheets");
  });

  it("finds an app by a word in either language, wherever it is", async () => {
    serve();
    renderWithProviders(<AppsPage />, { route: "/apps" });
    await screen.findByRole("link", { name: "Bosta" });
    await userEvent.type(screen.getByRole("searchbox", { name: "Search the apps" }), "شيت");
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Google Sheets"]);
  });

  it("says so when nothing matches, and goes back to everything", async () => {
    serve();
    renderWithProviders(<AppsPage />, { route: "/apps" });
    await screen.findByRole("link", { name: "Bosta" });
    await userEvent.type(screen.getByRole("searchbox", { name: "Search the apps" }), "zzzz");
    expect(screen.getByText("No app by that name")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show all apps" }));
    expect(screen.getByRole("link", { name: "Bosta" })).toBeInTheDocument();
  });

  it("shows one kind at a time from the list beside it, and the address says which", async () => {
    serve();
    renderWithProviders(<AppsPage />, { route: "/apps?type=pixels" });
    const kinds = await screen.findByRole("navigation", { name: "Sections" });
    expect(within(kinds).getByRole("button", { name: /^Pixels & tracking/ })).toHaveAttribute("aria-current", "true");
    expect(await screen.findByRole("link", { name: "TikTok" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Bosta" })).toBeNull();
    await userEvent.click(within(kinds).getByRole("button", { name: /^Shipping companies/ }));
    expect(screen.getByRole("link", { name: "Bosta" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "TikTok" })).toBeNull();
  });

  it("opens every app in a dialog, and an installed feature also straight from its button", async () => {
    serve();
    renderWithProviders(<AppsPage />, { route: "/apps?type=store" });
    expect(await screen.findByRole("link", { name: "Blog" })).toHaveAttribute("href", "/apps/blog?type=store");
    expect(screen.getByRole("link", { name: "Open Blog" })).toHaveAttribute("href", "/blog");
  });

  it("puts a removed feature back from its card", async () => {
    const calls = serve(["blog"]);
    renderWithProviders(<AppsPage />, { route: "/apps" });
    await userEvent.click(await screen.findByRole("button", { name: "Install Blog" }));
    await waitFor(() => expect(cardOf("Blog")).toHaveTextContent("Installed"));
    expect(callsTo(calls, "PUT", "/apps/blog")[0].body).toEqual({ installed: true });
  });

  it("shows a member only the apps their role opens, with nothing to install", async () => {
    signIn("confirmation_agent");
    serve(["loyalty"]);
    renderWithProviders(<AppsPage />, { route: "/apps" });
    await screen.findByRole("link", { name: "Returns" });
    expect(screen.queryByRole("link", { name: "Bosta" })).toBeNull();
    expect(screen.queryByRole("link", { name: /^Meta/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Install / })).toBeNull();
  });
});

describe("an app's dialog", () => {
  const open = (id: string) => renderWithProviders(<AppsPage />, { route: `/apps/${id}`, path: "/apps/:appId?" });

  it("opens over the library at the app's address, and closes back onto it", async () => {
    serve();
    open("blog?type=store");
    const dialog = await screen.findByRole("dialog", { name: "Blog" });
    expect(within(dialog).getByRole("heading", { name: "Blog" })).toHaveFocus();
    expect(await screen.findByRole("region", { name: /^Store & products/ })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.queryByRole("link", { name: "Bosta" })).toBeNull();
  });

  it("goes straight to InstaPay's own form, and a click beside it keeps what was typed", async () => {
    const calls = serve([], {
      "GET /manual-payments/methods": { methods: [{ id: "m1", kind: "wallet", label: "Vodafone Cash", accountNumber: "0100", paymentLink: null, instructions: null, active: true }] },
      "POST /manual-payments/methods": { method: { id: "m2" } },
    });
    open("instapay");
    const dialog = await screen.findByRole("dialog", { name: "InstaPay" });
    await userEvent.type(await within(dialog).findByLabelText("InstaPay account or number"), "nile@instapay");
    // The other kind has an app of its own.
    expect(within(dialog).queryByText("Vodafone Cash")).toBeNull();
    expect(within(dialog).queryByRole("radio")).toBeNull();
    fireEvent.mouseDown(dialog.parentElement!);
    expect(screen.getByRole("dialog", { name: "InstaPay" })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(callsTo(calls, "POST", "/manual-payments/methods")[0]?.body).toMatchObject({ kind: "instapay", label: "InstaPay", accountNumber: "nile@instapay" }));
  });

  it("removes a feature after saying what that does, and takes it out of the menu's list", async () => {
    const calls = serve();
    open("loyalty");
    await userEvent.click(await screen.findByRole("button", { name: "Remove" }));
    const dialog = await screen.findByRole("dialog", { name: /^Remove / });
    expect(dialog).toHaveTextContent("switched off for your shoppers");
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    expect(await screen.findByRole("button", { name: "Install" })).toBeInTheDocument();
    // Only the question closed: the app is still open, to be put back.
    expect(screen.getByRole("dialog")).toHaveTextContent("Not installed");
    expect(callsTo(calls, "PUT", "/apps/loyalty")[0].body).toEqual({ installed: false });
    expect(JSON.parse(localStorage.getItem("zimos.removedApps.ws_1")!)).toEqual(["loyalty"]);
  });

  it("is honest that what runs in the store goes on running", async () => {
    serve();
    open("exit-popup");
    await userEvent.click(await screen.findByRole("button", { name: "Remove" }));
    expect(await screen.findByRole("dialog", { name: /^Remove / })).toHaveTextContent("What you already put on your store stays there");
  });

  it("puts a feature in this member's side menu, and takes it out", async () => {
    serve();
    open("blog");
    await userEvent.click(await screen.findByRole("button", { name: "Show in the side menu" }));
    expect(await screen.findByRole("button", { name: "Take out of the side menu" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Take out of the side menu" }));
    expect(await screen.findByRole("button", { name: "Show in the side menu" })).toBeInTheDocument();
  });

  // The pixels' form is loaded when its app opens: the first time takes a moment.
  it("says a pixel is paused once it is, and reads where it stands once on opening", async () => {
    let on = true;
    const pixel = () => ({ id: "px_1", platform: "meta", pixelId: "123456789012345", label: "Main", capiEnabled: false, capiSupported: true, capiTokenSet: false, scope: { type: "all", ids: [] }, config: {}, isActive: on, createdAt: "2026-09-01T09:00:00.000Z", updatedAt: "2026-09-01T09:00:00.000Z" });
    const calls = serve([], {
      "GET /apps/connections": () => ({ ...CONNECTIONS, connections: { "pixel:meta": on ? "connected" : "paused" } }),
      "GET /tracking-pixels": () => ({ pixels: [pixel()], platforms: [{ name: "meta", capi: true, testEventCode: true, serverMode: "live" }], limit: 20 }),
      "PATCH /tracking-pixels/px_1": () => {
        on = false;
        return { pixel: pixel() };
      },
    });
    open("pixel-meta");
    const pause = (await screen.findAllByRole("button", { name: "Pause" }, { timeout: 20_000 }))[0];
    expect(callsTo(calls, "GET", "/apps/connections")).toHaveLength(1);
    const head = within(screen.getByRole("dialog")).getByRole("heading", { level: 2, name: /^(Meta|InstaPay)/ }).parentElement!;
    expect(head).toHaveTextContent("Connected");
    await userEvent.click(pause);
    await waitFor(() => expect(head).toHaveTextContent("Paused"));
  });

  it("says InstaPay is paused once its number is switched off", async () => {
    let active = true;
    const method = () => ({ id: "m1", kind: "instapay", label: "InstaPay", accountNumber: "nile@instapay", paymentLink: null, instructions: null, active, position: 0 });
    serve([], {
      "GET /apps/connections": () => ({ ...CONNECTIONS, connections: { "manual:instapay": active ? "connected" : "paused" } }),
      "GET /manual-payments/methods": () => ({ methods: [method()] }),
      "PATCH /manual-payments/methods/m1": () => {
        active = false;
        return { method: method() };
      },
    });
    open("instapay");
    await userEvent.click(await screen.findByRole("button", { name: "Disable" }));
    await waitFor(() => expect(within(screen.getByRole("dialog")).getByRole("heading", { level: 2, name: /^(Meta|InstaPay)/ }).parentElement).toHaveTextContent("Paused"));
  });

  it("does not offer an app the role may not open", async () => {
    signIn("confirmation_agent");
    serve();
    open("pixel-meta");
    expect(await screen.findByText("This app is not here")).toBeInTheDocument();
  });

  it("connects a sheet: keeps the address only when Google takes the test", async () => {
    const address = "https://script.google.com/macros/s/AKfy/exec";
    let status = "failed";
    const calls = serve([], {
      "GET /webhooks": { endpoints: [] },
      "POST /webhooks": { endpoint: { id: "wh_1" }, signingSecret: "whsec" },
      "POST /webhooks/wh_1/test": () => ({ delivery: { id: "d1", status } }),
      "DELETE /webhooks/wh_1": { ok: true },
    });
    open("google-sheets");
    const field = await screen.findByLabelText("Copy the web app URL and paste it here");

    await userEvent.type(field, "https://docs.google.com/spreadsheets/d/1");
    await userEvent.click(screen.getByRole("button", { name: "Connect the sheet" }));
    expect(screen.getByText(/This is not a web app address/)).toBeInTheDocument();

    await userEvent.clear(field);
    await userEvent.type(field, address);
    await userEvent.click(screen.getByRole("button", { name: "Connect the sheet" }));
    expect(await screen.findByText(/Google refused the address/)).toBeInTheDocument();
    expect(callsTo(calls, "DELETE", "/webhooks/wh_1")).toHaveLength(1);

    status = "delivered";
    await userEvent.click(screen.getByRole("button", { name: "Connect the sheet" }));
    await waitFor(() => expect(field).toHaveValue(""));
    expect(callsTo(calls, "DELETE", "/webhooks/wh_1")).toHaveLength(1);
    const { url, events } = callsTo(calls, "POST", "/webhooks")[1].body as { url: string; events: string[] };
    expect(url).toMatch(new RegExp(`^${address.replace(/[.?]/g, "\\$&")}\\?token=[0-9a-f]{48}$`));
    expect(events).toEqual(["order.created", "order.updated", "order.status_changed"]);
  });
});

describe("a feature of the library", () => {
  it("is in the menu under Apps alone, pinned or not", async () => {
    serve(["loyalty"]);
    renderWithProviders(<DashboardLayout />, { route: "/" });
    const menu = await screen.findByRole("navigation", { name: "Main navigation" });
    await waitFor(() => expect(menu.querySelector('a[href="/loyalty"]')).toBeNull());
    expect(menu.querySelector('a[href="/apps"]')).not.toBeNull();
    expect(menu.querySelector('a[href="/blog"]')).toBeNull();
    expect(menu.querySelector('a[href="/discounts"]')).not.toBeNull();
  });
});
