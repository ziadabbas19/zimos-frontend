import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { Workspace } from "@store-builder/api-client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { NAV_GROUPS, NAV_LABELS, isNavItemVisible, sidebarRow, type NavItem } from "@/lib/navigation";
import { api, authMock, fake, testWorkspace, workspaceMock } from "@/test/mocks";
import { forgetMobileNav, seedMobileNav } from "@/lib/mobileNav";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SYSTEM_ROLE_PERMISSIONS } from "@/test/systemRoles";

function store(role: string) {
  workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role, permissions: SYSTEM_ROLE_PERMISSIONS[role] });
  workspaceMock.workspaces = [workspaceMock.currentWorkspace];
}

/** The work waiting in the store: calls due, orders to ship, unread messages. */
function waiting(counts: { toConfirm: number; toShip: number; unread: number }) {
  api.getConfirmationQueueCounts.mockResolvedValue(fake({ pendingDue: counts.toConfirm }));
  api.getOrderPipeline.mockResolvedValue(fake({ stages: { ready_to_ship: counts.toShip } }));
  // Only the inbox's own request is answered; anything else the shell asks stays pending, as by default.
  api.request.mockImplementation(((path: string) =>
    String(path).includes("/inbox/")
      ? Promise.resolve({ conversations: [], nextCursor: null, counts: { unread: counts.unread } })
      : new Promise<never>(() => undefined)) as never);
}

// The counts are one poll shared by the whole shell (lib/workCounts.ts): every test answers it,
// so a request left hanging by one test is not what the next one waits behind.
beforeEach(() => waiting({ toConfirm: 0, toShip: 0, unread: 0 }));

function sideMenu() {
  return screen.getByRole("navigation", { name: "Main navigation" });
}

function rowNames(menu: HTMLElement): string[] {
  return within(menu)
    .getAllByRole("link")
    .map((row) => row.getAttribute("aria-label") ?? row.querySelector("span.min-w-0")?.textContent ?? "");
}

/** What lib/navigation.ts says this role sees, in its order: one row for the screens that share one. */
function expectedRows(role: string): string[] {
  const canSee = (item: NavItem) => isNavItemVisible(item, SYSTEM_ROLE_PERMISSIONS[role]);
  return NAV_GROUPS.flatMap((group) => group.items.filter((item) => canSee(item) && sidebarRow(item, canSee) === item)).map((item) => NAV_LABELS.en[item.key]);
}

describe("the side menu", () => {
  it("lists every row of our navigation, in its order, for the owner", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/" });
    expect(rowNames(sideMenu())).toEqual(expectedRows("owner"));
    expect(rowNames(sideMenu())).toContain("Analytics");
    // The store first; what a row holds is a tab of it, not a row.
    expect(rowNames(sideMenu()).slice(0, 4)).toEqual(["Home", "Store editor", "Funnels", "Products"]);
    for (const name of ["My Plan", "Payments", "Shipping & Tax", "Returns", "Lost orders", "Confirmation queue", "Reviews", "Profit"]) expect(rowNames(sideMenu())).not.toContain(name);
  });

  it("leaves out what a role cannot open", () => {
    store("order_operator");
    renderWithProviders(<DashboardLayout />, { route: "/" });
    const rows = rowNames(sideMenu());
    expect(rows).toEqual(expectedRows("order_operator"));
    expect(rows).not.toContain("Analytics");
    expect(rows).not.toContain("Profit");
  });

  it("shows no entry of a feature whose switch is off", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/" });
    const rows = rowNames(sideMenu());
    for (const name of ["Gift cards", "Blog", "Questions", "Size charts", "Loyalty & rewards", "AI studio"]) expect(rows).not.toContain(name);
  });

  it("lights one row: the page you are on, also from a page deeper in it", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/orders/ord_1" });
    const current = within(sideMenu())
      .getAllByRole("link")
      .filter((row) => row.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("Orders");
    expect(current[0]).toHaveAttribute("href", "/orders");
  });

  it("shows every group open under its heading, with nothing to unfold", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/marketing" });
    expect(within(sideMenu()).getByRole("heading", { name: "Your store" })).toBeInTheDocument();
    expect(within(sideMenu()).queryByRole("button", { name: /Expand|Collapse/ })).not.toBeInTheDocument();
    expect(rowNames(sideMenu())).toEqual(expect.arrayContaining(["Store editor", "Funnels", "Products", "Offers"]));
  });

  it("gives screens of one kind one row, lit on each of them", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/discounts" });
    expect(rowNames(sideMenu())).not.toContain("Discounts");
    expect(within(sideMenu()).getByRole("link", { name: "Offers" })).toHaveClass("bg-primary");
    // These pages draw their own tabs (OffersHub): not a second row.
    expect(screen.queryByRole("navigation", { name: "Offers: pages" })).not.toBeInTheDocument();
  });

  it("puts the screens of one row a tab apart over the page", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/digital" });
    const tabs = screen.getByRole("navigation", { name: "Products: pages" });
    expect(within(tabs).getAllByRole("link").map((tab) => tab.getAttribute("href"))).toEqual(["/catalog", "/reviews", "/digital", "/courses", "/media", "/shoppable-images"]);
    expect(within(tabs).getByRole("link", { current: "page" })).toHaveAttribute("href", "/digital");
  });

  it("draws no tabs over what is opened from a screen", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/catalog/prd_1" });
    expect(document.querySelector('[data-slot="section-tabs"]')).toBeNull();
  });

  it("gives a role that cannot open the row's page the first of its tabs it can", () => {
    store("order_operator");
    renderWithProviders(<DashboardLayout />, { route: "/" });
    const support = within(sideMenu()).getAllByRole("link").map((row) => row.getAttribute("href"));
    expect(support).not.toContain("/support");
    expect(support).toContain("/services");
  });

  it("folds to a rail of icons that still say their names, and remembers it", async () => {
    store("owner");
    const { user } = renderWithProviders(<DashboardLayout />, { route: "/" });
    const aside = sideMenu().closest("aside")!;
    expect(aside).not.toHaveAttribute("data-rail");

    // The arrow is in the menu, across from the logo, and nowhere in the toolbar.
    const fold = screen.getByRole("button", { name: "Fold the side menu" });
    expect(aside).toContainElement(fold);
    expect(fold).toHaveAttribute("aria-expanded", "true");
    await user.click(fold);
    expect(aside).toHaveAttribute("data-rail");
    expect(localStorage.getItem("zimos.menu.rail")).toBe("on");
    expect(rowNames(sideMenu())).toEqual(expectedRows("owner"));

    await user.click(screen.getByRole("button", { name: "Unfold the side menu" }));
    expect(aside).not.toHaveAttribute("data-rail");
  });

  it("keeps the logo alone at its top in Arabic too: no name written beside it", async () => {
    store("owner");
    const { user } = renderWithProviders(<DashboardLayout />, { route: "/" });
    await user.click(screen.getByRole("button", { name: "Language" }));
    await user.click(await screen.findByRole("button", { name: /^العربية/ }));
    const home = await screen.findByRole("link", { name: /لوحة تحكم زيموس/ });
    expect(home.querySelector(".zimos-logo")).toBeInTheDocument();
    expect(home.querySelector("svg")).toBeNull();
  });

  it("pins settings and support at its foot, and leaves the account to the toolbar", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/settings" });
    const foot = document.querySelector<HTMLElement>('aside [data-slot="menu-foot"]')!;
    expect(rowNames(foot)).toEqual(["Settings", "Contact support"]);
    // A row that says its name, not an icon to guess at.
    expect(within(foot).getByRole("link", { name: "Contact support" })).toHaveTextContent("Contact support");
    expect(within(foot).getByRole("link", { name: "Settings" })).toHaveAttribute("aria-current", "page");
    expect(within(sideMenu().closest("aside")!).queryByRole("button", { name: /Sign out|Switch store/ })).not.toBeInTheDocument();
  });

  it("counts the work waiting on its rows, and says it in words", async () => {
    store("owner");
    waiting({ toConfirm: 4, toShip: 2, unread: 0 });
    renderWithProviders(<DashboardLayout />, { route: "/" });
    const orders = within(sideMenu()).getByRole("link", { name: /^Orders/ });
    await waitFor(() => expect(orders).toHaveTextContent("2"));
    // The digits are for the eye; a screen reader hears the counts in words. The calls are not a tab of Orders, so not its count.
    expect(orders).toHaveAccessibleName(/^Orders\s*, 2 ready to ship$/);
    expect(within(sideMenu()).queryByRole("link", { name: /Confirmation queue/ })).not.toBeInTheDocument();
  });

  it("keeps the confirmation queue off the orders' tabs, and shows its tab while it is open", () => {
    store("owner");
    const tabs = () => within(document.querySelector<HTMLElement>('[data-slot="section-tabs"]')!).getAllByRole("link").map((tab) => tab.textContent);
    const { unmount } = renderWithProviders(<DashboardLayout />, { route: "/orders" });
    expect(tabs()).toContain("Returns");
    expect(tabs().join()).not.toMatch(/Confirmation queue/);
    unmount();
    renderWithProviders(<DashboardLayout />, { route: "/confirmation-queue" });
    expect(tabs().join()).toMatch(/Confirmation queue/);
  });

  it("carries our logo", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/" });
    const aside = sideMenu().closest("aside")!;
    expect(aside.querySelector(".zimos-logo")).not.toBeNull();
  });
});

describe("the toolbar", () => {
  it("names the open store, and opens the merchant's stores, their details and another account", async () => {
    store("owner");
    workspaceMock.workspaces = [workspaceMock.currentWorkspace!, fake<Workspace>({ id: "ws_2", name: "Delta Store", slug: "delta", role: "owner" })];
    const { user } = renderWithProviders(<DashboardLayout />, { route: "/" });
    const account = screen.getByRole("button", { name: "Account menu" });
    expect(account).toHaveTextContent("Nile Store");

    await user.click(account);
    expect(await screen.findByRole("menuitem", { name: /Nile Store.*open now/ })).toBeInTheDocument();
    for (const name of ["Add a store", "Edit your details", "Use another account", "Sign out"]) expect(screen.getByRole("menuitem", { name })).toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Delta Store" }));
    expect(workspaceMock.selectWorkspace).toHaveBeenCalledWith("ws_2");
  });

  it("keeps the language and light or dark at the foot of the side menu, not in the account menu", async () => {
    store("owner");
    const { user } = renderWithProviders(<DashboardLayout />, { route: "/orders" });
    const foot = document.querySelector<HTMLElement>('aside [data-slot="menu-foot"]')!;
    expect(within(foot).getByRole("button", { name: /Switch to (dark|light) mode/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Account menu" }));
    await screen.findByRole("menuitem", { name: "Sign out" });
    expect(screen.queryByRole("menuitem", { name: /العربية|Dark mode|Light mode|Hide the side menu|Keyboard shortcuts/ })).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(within(foot).getByRole("button", { name: "Language" }));
    expect(await screen.findByRole("button", { name: /^English$/ })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: /^العربية/ }));
    expect(await within(foot).findByRole("button", { name: "اللغة" })).toBeInTheDocument();
  });

  it("has search, the store's link with copy, alerts and the account, and nothing set only once", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/orders" });
    const toolbar = screen.getByRole("banner", { name: "Toolbar" });
    expect(within(toolbar).getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(within(toolbar).getByRole("link", { name: /View store/ })).toHaveAttribute("target", "_blank");
    expect(within(toolbar).getByRole("button", { name: "Copy link" })).toBeInTheDocument();
    // The language and light or dark are set once: at the foot of the side menu, not here.
    expect(within(toolbar).queryByRole("button", { name: /Arabic|العربية|عربي/ })).not.toBeInTheDocument();
    expect(within(toolbar).queryByRole("button", { name: /dark|light/i })).not.toBeInTheDocument();
    expect(within(toolbar).getByRole("button", { name: /notification/i })).toBeInTheDocument();
    expect(within(toolbar).getByRole("button", { name: "Account menu" })).toBeInTheDocument();
    // Where you are: the group, then the page.
    expect(within(toolbar).getByRole("navigation", { name: "You are here" })).toHaveTextContent("Orders");
  });

  it("asks before signing out from the account menu", async () => {
    store("owner");
    const { user } = renderWithProviders(<DashboardLayout />, { route: "/" });
    await user.click(screen.getByRole("button", { name: "Account menu" }));
    await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));
    expect(await screen.findByRole("alertdialog", { name: "Sign out?" })).toBeInTheDocument();
    expect(authMock.logout).not.toHaveBeenCalled();
  });

  it("hides and shows the side menu, and remembers it", async () => {
    store("owner");
    const { user, container } = renderWithProviders(<DashboardLayout />, { route: "/" });
    const frame = container.querySelector(".glass-app")!;
    expect(frame).not.toHaveAttribute("data-focus");

    await user.keyboard("f");
    expect(frame).toHaveAttribute("data-focus", "on");
    expect(localStorage.getItem("zimos.focus")).toBe("on");

    await user.click(screen.getByRole("button", { name: "Show the side menu" }));
    expect(frame).not.toHaveAttribute("data-focus");
  });
});

describe("the browser tab", () => {
  it("names the store but keeps the ZIMOS icon, whatever pictures the store has", () => {
    const icon = document.head.appendChild(Object.assign(document.createElement("link"), { rel: "icon", type: "image/png" }));
    icon.setAttribute("href", "/icon.png");
    renderWithProviders(<DashboardLayout />, {
      workspace: { currentWorkspace: { ...testWorkspace, logoUrl: "https://cdn.example.com/logo.png", settings: { general: { favicon_url: "https://cdn.example.com/fav.png" } } } as Workspace },
    });
    expect(document.title).toBe(`${testWorkspace.name} — Dashboard`);
    expect(icon).toHaveAttribute("href", "/icon.png");
    icon.remove();
  });
});

describe("the phone dock and menu", () => {
  function dock() {
    return screen.getByRole("navigation", { name: "Quick navigation" });
  }
  function slots(): string[] {
    return [...dock().querySelectorAll('[data-slot="dock-item"]')].map((slot) => slot.querySelector(".zimos-dock-label")?.textContent ?? "");
  }

  it("has the four everyday pages and More, each at our navigation's address", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/orders" });
    expect(slots()).toEqual(["Today", "Store", "Products", "Orders", "More"]);
    expect(within(dock()).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/", "/website", "/catalog", "/orders"]);
    expect(within(dock()).getByRole("link", { name: "Orders" })).toHaveAttribute("aria-current", "page");
  });

  it("gives a role only the slots it has a use for", () => {
    store("editor");
    renderWithProviders(<DashboardLayout />, { route: "/" });
    expect(slots()).toEqual(["Today", "Store", "Products", "More"]);
  });

  it("counts the calls waiting on the queue's own slot only, never on Orders", async () => {
    store("owner");
    waiting({ toConfirm: 3, toShip: 0, unread: 0 });
    const { unmount } = renderWithProviders(<DashboardLayout />, { route: "/" });
    await within(dock()).findByRole("link", { name: "Orders" });
    expect(dock()).not.toHaveTextContent("waiting for a call");
    unmount();
    // Arranged by this member: the queue has a slot of its own.
    seedMobileNav("ws_1", fake({ shortcuts: ["orders", "confirmation_queue"], available: ["orders", "confirmation_queue"] }));
    renderWithProviders(<DashboardLayout />, { route: "/" });
    await waitFor(() => expect(dock()).toHaveTextContent("3 waiting for a call"));
    expect(within(dock()).getByRole("link", { name: "Orders" })).not.toHaveTextContent("waiting for a call");
    forgetMobileNav();
  });

  it("opens the whole menu from More, without the dock's own pages, and closes on Escape", async () => {
    store("owner");
    const { user } = renderWithProviders(<DashboardLayout />, { route: "/" });
    expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();

    await user.click(within(dock()).getByRole("button", { name: "More" }));
    const sheet = screen.getByRole("dialog", { name: "Menu" });
    const tiles = rowNames(within(sheet).getByRole("navigation", { name: "Main navigation" }));
    // The side menu's rows less the dock's; a tab (`under`) opens from its row's page.
    const expected = NAV_GROUPS.flatMap((group) => group.items)
      .filter((item) => !item.under && !["/", "/website", "/catalog", "/orders"].includes(item.to))
      .map((item) => NAV_LABELS.en[item.key]);
    expect(tiles).toEqual(expected);
    expect(tiles).not.toContain("Returns");
    // The store, its link, the language and light or dark are in the sheet too.
    expect(within(sheet).getByRole("button", { name: "Switch store" })).toBeInTheDocument();
    expect(within(sheet).getByRole("button", { name: /dark|light/i })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("names the slots in formal Arabic", () => {
    store("owner");
    renderWithProviders(<DashboardLayout />, { route: "/", locale: "ar" });
    const names = [...screen.getByRole("navigation", { name: "التنقل السريع" }).querySelectorAll(".zimos-dock-label")].map((label) => label.textContent);
    expect(names).toEqual(["اليوم", "المتجر", "المنتجات", "الطلبات", "المزيد"]);
  });
});
